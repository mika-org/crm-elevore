import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { InvoiceStatus, PipelineStage } from '@prisma/client';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const now = new Date();
    const currentYear = now.getFullYear();

    // 1. Ambil seluruh data faktur aktif
    const allInvoices = await prisma.invoice.findMany({
      where: { status: { not: InvoiceStatus.DIBATALKAN } },
      include: {
        customer: { select: { id: true, name: true, code: true } },
        items: true,
      },
      orderBy: { issueDate: 'desc' },
    });

    // 2. Metrik Keuangan Utama
    const totalInvoiceAmount = allInvoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalPaidAmount = allInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOutstanding = allInvoices.reduce((s, i) => s + i.balanceAmount, 0);

    const overdueInvoices = allInvoices.filter(
      (i) => i.balanceAmount > 0 && new Date(i.dueDate) < now && i.status !== InvoiceStatus.LUNAS
    );
    const totalOverdue = overdueInvoices.reduce((s, i) => s + i.balanceAmount, 0);

    // Hitungan Jumlah Faktur berdasarkan Status Nyata
    const runningOrdersCount = allInvoices.filter((i) => i.status !== InvoiceStatus.LUNAS).length;
    const completedOrdersCount = allInvoices.filter((i) => i.status === InvoiceStatus.LUNAS).length;

    // 3. Metrik CRM Pelanggan & Prospek
    const totalCustomers = await prisma.customer.count();
    const totalLeads = await prisma.lead.count();
    const convertedLeads = await prisma.lead.count({ where: { status: 'DIKONVERSI' } });
    const leadConversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;

    // 4. Perhitungan Real 12 Bulan (Jan - Des) dari Database Faktur & Pembayaran
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthlyStats = monthNames.map((month, idx) => {
      // Filter faktur terbit di bulan idx tahun berjalan
      const invoicesInMonth = allInvoices.filter((inv) => {
        const d = new Date(inv.issueDate);
        return d.getMonth() === idx && d.getFullYear() === currentYear;
      });

      const salesAmount = invoicesInMonth.reduce((sum, inv) => sum + inv.totalAmount, 0);
      const profitAmount = invoicesInMonth.reduce((sum, inv) => sum + inv.paidAmount, 0);

      return {
        month,
        sales: salesAmount,
        profit: profitAmount,
      };
    });

    // Cari nilai maksimum untuk normalisasi tinggi grafik
    const maxVal = Math.max(
      1,
      ...monthlyStats.map((m) => Math.max(m.sales, m.profit))
    );

    const normalizedMonthlyStats = monthlyStats.map((m) => ({
      ...m,
      salesPercent: Math.max(8, Math.round((m.sales / maxVal) * 100)),
      profitPercent: Math.max(8, Math.round((m.profit / maxVal) * 100)),
    }));

    // 5. Rincian Status untuk Donut Chart (Real Data)
    const finishedCount = completedOrdersCount;
    const inProgressCount = allInvoices.filter(
      (i) => i.status === InvoiceStatus.SEBAGIAN || i.status === InvoiceStatus.TERKIRIM || i.status === InvoiceStatus.JATUH_TEMPO
    ).length;
    const notStartedCount = allInvoices.filter((i) => i.status === InvoiceStatus.DRAFT).length;
    const totalStatusCount = Math.max(1, allInvoices.length);

    const donutBreakdown = {
      finished: {
        count: finishedCount,
        percent: Math.round((finishedCount / totalStatusCount) * 100),
      },
      inProgress: {
        count: inProgressCount,
        percent: Math.round((inProgressCount / totalStatusCount) * 100),
      },
      notStarted: {
        count: notStartedCount,
        percent: Math.round((notStartedCount / totalStatusCount) * 100),
      },
    };

    // 6. Transaksi & Faktur Terkini (Real Data dari Tabel Invoices)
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

    return NextResponse.json({
      metrics: {
        totalInvoiceAmount,
        totalPaidAmount,
        totalOutstanding,
        totalOverdue,
        totalCustomers,
        totalLeads,
        leadConversionRate,
        runningOrdersCount,
        completedOrdersCount,
      },
      monthlyStats: normalizedMonthlyStats,
      donutBreakdown,
      recentOrders,
    });
  } catch (error) {
    console.error('Reports GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat ringkasan laporan.' }, { status: 500 });
  }
}
