import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { CashflowStatus, CashflowType, InvoiceStatus, PipelineStage, QuotationStatus } from '@prisma/client';
import { getCashflowPaymentBreakdown } from '@/lib/financial';

function getDateFilter(period: string | null) {
  const now = new Date();
  if (period === 'this_month') {
    return { gte: new Date(now.getFullYear(), now.getMonth(), 1) };
  }
  if (period === 'last_3_months') {
    return { gte: new Date(now.getFullYear(), now.getMonth() - 2, 1) };
  }
  if (period === 'this_year') {
    return { gte: new Date(now.getFullYear(), 0, 1) };
  }
  return undefined;
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all';
    const dateRange = getDateFilter(period);

    const now = new Date();
    const currentYear = now.getFullYear();

    // 1. Ambil data paralel dari semua modul
    const [
      allInvoices,
      allDeals,
      allCashflows,
      totalCustomers,
      totalLeads,
      convertedLeads,
      totalQuotations,
      approvedQuotations,
    ] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          status: { not: InvoiceStatus.DIBATALKAN },
          ...(dateRange ? { issueDate: dateRange } : {}),
        },
        include: {
          customer: { select: { id: true, name: true, code: true } },
          items: true,
        },
        orderBy: { issueDate: 'desc' },
      }),
      prisma.deal.findMany({
        where: dateRange ? { createdAt: dateRange } : undefined,
        select: { id: true, stage: true, value: true },
      }),
      prisma.cashflow.findMany({
        where: dateRange ? { transactionDate: dateRange } : undefined,
        select: {
          id: true,
          code: true,
          type: true,
          status: true,
          category: true,
          title: true,
          amount: true,
          paidAmount: true,
          balanceAmount: true,
          transactionDate: true,
          paidAt: true,
          paymentMethod: true,
          referenceNumber: true,
          notes: true,
        },
        orderBy: { transactionDate: 'desc' },
      }),
      prisma.customer.count(),
      prisma.lead.count({ where: dateRange ? { createdAt: dateRange } : undefined }),
      prisma.lead.count({
        where: {
          status: 'DIKONVERSI',
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
      }),
      prisma.quotation.count({ where: dateRange ? { date: dateRange } : undefined }),
      prisma.quotation.count({
        where: {
          status: QuotationStatus.DISETUJUI,
          ...(dateRange ? { date: dateRange } : {}),
        },
      }),
    ]);

    // 2. Metrik Keuangan Faktur
    const totalInvoiceAmount = allInvoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalPaidAmount = allInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOutstanding = allInvoices.reduce((s, i) => s + i.balanceAmount, 0);

    const overdueInvoices = allInvoices.filter(
      (i) => i.balanceAmount > 0 && new Date(i.dueDate) < now && i.status !== InvoiceStatus.LUNAS
    );
    const totalOverdue = overdueInvoices.reduce((s, i) => s + i.balanceAmount, 0);

    const runningOrdersCount = allInvoices.filter((i) => i.status !== InvoiceStatus.LUNAS).length;
    const completedOrdersCount = allInvoices.filter((i) => i.status === InvoiceStatus.LUNAS).length;

    const leadConversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;
    const quotationWinRate = totalQuotations > 0 ? Math.round((approvedQuotations / totalQuotations) * 100) : 0;

    // 3. Ringkasan Kas & Laba Rugi (Cashflows + Invoice Paid)
    let totalPemasukanKas = 0;
    let totalPengeluaranKas = 0;
    let belumBayarPengeluaran = 0;
    const expenseCatMap = new Map<string, { total: number; count: number }>();

    for (const cf of allCashflows) {
      const { paidAmount, balanceAmount } = getCashflowPaymentBreakdown(cf);
      if (cf.type === CashflowType.PEMASUKAN) {
        totalPemasukanKas += paidAmount;
      } else {
        if (paidAmount > 0) {
          totalPengeluaranKas += paidAmount;
          const prev = expenseCatMap.get(cf.category) || { total: 0, count: 0 };
          expenseCatMap.set(cf.category, { total: prev.total + paidAmount, count: prev.count + 1 });
        }
        if (balanceAmount > 0) {
          belumBayarPengeluaran += balanceAmount;
        }
      }
    }

    const totalPemasukanGabungan = totalPaidAmount + totalPemasukanKas;
    const labaBersih = totalPemasukanGabungan - totalPengeluaranKas;

    const expenseByCategory = Array.from(expenseCatMap.entries())
      .map(([category, val]) => ({
        category,
        total: val.total,
        count: val.count,
        percent: totalPengeluaranKas > 0 ? Math.round((val.total / totalPengeluaranKas) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    // 4. Distribusi Pipeline Penjualan (Real Data)
    const stageOrder: PipelineStage[] = [
      PipelineStage.PROSPEK,
      PipelineStage.PENDEKATAN,
      PipelineStage.PROPOSAL,
      PipelineStage.NEGOSIASI,
      PipelineStage.MENANG,
      PipelineStage.KALAH,
    ];
    const pipelineStages = stageOrder.map((stage) => {
      const dealsInStage = allDeals.filter((d) => d.stage === stage);
      return {
        stage,
        count: dealsInStage.length,
        totalValue: dealsInStage.reduce((sum, d) => sum + (d.value || 0), 0),
      };
    });

    // 5. Top Pelanggan berdasarkan Omset Faktur
    const customerMap = new Map<
      string,
      { id: string; code: string; name: string; invoiceCount: number; totalBilled: number; totalPaid: number; balance: number }
    >();
    for (const inv of allInvoices) {
      const cid = inv.customer?.id || 'unknown';
      const existing = customerMap.get(cid) || {
        id: cid,
        code: inv.customer?.code || '-',
        name: inv.customer?.name || 'Pelanggan Umum',
        invoiceCount: 0,
        totalBilled: 0,
        totalPaid: 0,
        balance: 0,
      };
      existing.invoiceCount += 1;
      existing.totalBilled += inv.totalAmount;
      existing.totalPaid += inv.paidAmount;
      existing.balance += inv.balanceAmount;
      customerMap.set(cid, existing);
    }
    const topCustomers = Array.from(customerMap.values()).sort((a, b) => b.totalBilled - a.totalBilled);

    // 6. Laporan Umur Piutang (AR Aging)
    const arBuckets = { current: 0, d1_30: 0, d31_60: 0, d60plus: 0 };
    const unpaidInvoices = allInvoices
      .filter((inv) => inv.balanceAmount > 0 && inv.status !== InvoiceStatus.LUNAS)
      .map((inv) => {
        const diffDays = Math.floor((now.getTime() - new Date(inv.dueDate).getTime()) / (1000 * 60 * 60 * 24));
        let agingLabel = 'Belum Jatuh Tempo';
        if (diffDays <= 0) {
          arBuckets.current += inv.balanceAmount;
        } else if (diffDays <= 30) {
          arBuckets.d1_30 += inv.balanceAmount;
          agingLabel = `${diffDays} hari lewat`;
        } else if (diffDays <= 60) {
          arBuckets.d31_60 += inv.balanceAmount;
          agingLabel = `${diffDays} hari lewat`;
        } else {
          arBuckets.d60plus += inv.balanceAmount;
          agingLabel = `${diffDays} hari lewat`;
        }

        return {
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          customerName: inv.customer?.name || '-',
          customerCode: inv.customer?.code || '-',
          issueDate: inv.issueDate,
          dueDate: inv.dueDate,
          totalAmount: inv.totalAmount,
          paidAmount: inv.paidAmount,
          balanceAmount: inv.balanceAmount,
          status: inv.status,
          overdueDays: Math.max(0, diffDays),
          agingLabel,
        };
      })
      .sort((a, b) => b.overdueDays - a.overdueDays);

    // 7. Statistik Bulanan 12 Bulan (Jan - Des tahun berjalan)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthlyStats = monthNames.map((month, idx) => {
      const invoicesInMonth = allInvoices.filter((inv) => {
        const d = new Date(inv.issueDate);
        return d.getMonth() === idx && d.getFullYear() === currentYear;
      });
      const cashflowsInMonth = allCashflows.filter((cf) => {
        const d = new Date(cf.transactionDate);
        return (
          d.getMonth() === idx &&
          d.getFullYear() === currentYear &&
          (cf.status === CashflowStatus.SUDAH_BAYAR || cf.status === CashflowStatus.SEBAGIAN)
        );
      });

      const salesAmount = invoicesInMonth.reduce((sum, inv) => sum + inv.totalAmount, 0);
      const profitAmount =
        invoicesInMonth.reduce((sum, inv) => sum + inv.paidAmount, 0) +
        cashflowsInMonth
          .filter((cf) => cf.type === CashflowType.PEMASUKAN)
          .reduce((sum, cf) => sum + getCashflowPaymentBreakdown(cf).paidAmount, 0);
      const expenseAmount = cashflowsInMonth
        .filter((cf) => cf.type === CashflowType.PENGELUARAN)
        .reduce((sum, cf) => sum + getCashflowPaymentBreakdown(cf).paidAmount, 0);

      return {
        month,
        sales: salesAmount,
        profit: profitAmount,
        expense: expenseAmount,
        net: profitAmount - expenseAmount,
      };
    });

    const maxVal = Math.max(
      1,
      ...monthlyStats.map((m) => Math.max(m.sales, m.profit, m.expense))
    );

    const normalizedMonthlyStats = monthlyStats.map((m) => ({
      ...m,
      salesPercent: m.sales > 0 ? Math.max(8, Math.round((m.sales / maxVal) * 100)) : 0,
      profitPercent: m.profit > 0 ? Math.max(8, Math.round((m.profit / maxVal) * 100)) : 0,
      expensePercent: m.expense > 0 ? Math.max(8, Math.round((m.expense / maxVal) * 100)) : 0,
    }));

    // 8. Donut Chart Status Faktur (untuk Dashboard)
    const finishedCount = completedOrdersCount;
    const inProgressCount = allInvoices.filter(
      (i) =>
        i.status === InvoiceStatus.SEBAGIAN ||
        i.status === InvoiceStatus.TERKIRIM ||
        i.status === InvoiceStatus.JATUH_TEMPO
    ).length;
    const notStartedCount = allInvoices.filter((i) => i.status === InvoiceStatus.DRAFT).length;
    const totalStatusCount = Math.max(1, allInvoices.length);

    const donutBreakdown = {
      finished: { count: finishedCount, percent: Math.round((finishedCount / totalStatusCount) * 100) },
      inProgress: { count: inProgressCount, percent: Math.round((inProgressCount / totalStatusCount) * 100) },
      notStarted: { count: notStartedCount, percent: Math.round((notStartedCount / totalStatusCount) * 100) },
    };

    // 9. Transaksi Terkini (untuk Dashboard)
    const recentOrders = allInvoices.slice(0, 6).map((inv, idx) => {
      let statusLabel = 'Draf';
      let statusStyle = 'bg-slate-100 text-slate-700 border border-slate-200';

      if (inv.status === InvoiceStatus.LUNAS) {
        statusLabel = 'Pesanan Selesai';
        statusStyle = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      } else if (inv.status === InvoiceStatus.SEBAGIAN) {
        statusLabel = 'Sebagian Dibayar';
        statusStyle = 'bg-amber-50 text-amber-700 border border-amber-200';
      } else if (inv.status === InvoiceStatus.TERKIRIM) {
        statusLabel = 'Terkirim';
        statusStyle = 'bg-purple-50 text-[#7033F5] border border-purple-200';
      } else if (inv.status === InvoiceStatus.JATUH_TEMPO) {
        statusLabel = 'Jatuh Tempo';
        statusStyle = 'bg-rose-50 text-rose-700 border border-rose-200';
      }

      return {
        id: inv.id,
        no: String(idx + 1).padStart(2, '0'),
        invoiceNumber: inv.invoiceNumber,
        date: inv.issueDate,
        productName: inv.items?.[0]?.name || 'Layanan Elevore',
        additionalItemsCount: inv.items.length > 1 ? inv.items.length - 1 : 0,
        customerName: inv.customer?.name || 'Pelanggan Umum',
        customerCode: inv.customer?.code || '',
        amount: inv.totalAmount,
        statusLabel,
        statusStyle,
        balanceAmount: inv.balanceAmount,
      };
    });

    // 10. Detail Lengkap Transaksi (Faktur + Kas & Keuangan) untuk Sheet 2 Ekspor Excel
    const detailTransactions = [
      ...allInvoices.map((inv) => ({
        code: inv.invoiceNumber,
        source: 'Faktur',
        type: 'PENJUALAN / TAGIHAN',
        category: inv.customer?.name || 'Pelanggan Umum',
        title: inv.items?.map((it) => `${it.name} (${it.quantity}x)`).join('; ') || 'Faktur Tagihan',
        transactionDate: inv.issueDate,
        dueDate: inv.dueDate,
        subtotal: inv.subtotal,
        discountAmount: inv.discountAmount,
        taxRate: inv.taxRate,
        taxAmount: inv.taxAmount,
        totalAmount: inv.totalAmount,
        paidAmount: inv.paidAmount,
        balanceAmount: inv.balanceAmount,
        status: inv.status,
        paymentMethod: 'TRANSFER_BANK',
        referenceNumber: inv.customer?.code || '-',
        notes: inv.notes || '',
      })),
      ...allCashflows.map((cf) => {
        const { paidAmount, balanceAmount } = getCashflowPaymentBreakdown(cf);
        return {
          code: cf.code,
          source: 'Kas & Keuangan',
          type: cf.type,
          category: cf.category,
          title: cf.title,
          transactionDate: cf.transactionDate,
          dueDate: cf.paidAt || null,
          subtotal: cf.amount,
          discountAmount: 0,
          taxRate: 0,
          taxAmount: 0,
          totalAmount: cf.amount,
          paidAmount,
          balanceAmount,
          status: cf.status,
          paymentMethod: cf.paymentMethod,
          referenceNumber: cf.referenceNumber || '-',
          notes: cf.notes || '',
        };
      }),
    ].sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());

    return NextResponse.json({
      period,
      metrics: {
        totalInvoiceAmount,
        totalPaidAmount,
        totalOutstanding,
        totalOverdue,
        totalCustomers,
        totalLeads,
        convertedLeads,
        leadConversionRate,
        totalQuotations,
        approvedQuotations,
        quotationWinRate,
        runningOrdersCount,
        completedOrdersCount,
      },
      cashflowSummary: {
        totalPemasukanKas,
        totalPengeluaranKas,
        totalPemasukanGabungan,
        labaBersih,
        belumBayarPengeluaran,
      },
      expenseByCategory,
      pipelineStages,
      topCustomers,
      arAging: {
        buckets: arBuckets,
        invoices: unpaidInvoices,
      },
      monthlyStats: normalizedMonthlyStats,
      donutBreakdown,
      recentOrders,
      detailTransactions,
    });
  } catch (error) {
    console.error('Reports GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat ringkasan laporan.' }, { status: 500 });
  }
}
