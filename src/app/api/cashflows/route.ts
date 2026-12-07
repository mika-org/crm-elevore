import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateNextBillingDate, getCashflowPaymentBreakdown } from '@/lib/financial';
import { CashflowStatus, CashflowType, PaymentMethod, RecurringInterval } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const recurring = searchParams.get('recurring');
    const search = searchParams.get('q');

    const where: any = {};
    if (type && type !== 'ALL') where.type = type;
    if (status && status !== 'ALL') {
      if (status === 'UNPAID') {
        where.status = { in: [CashflowStatus.BELUM_BAYAR, CashflowStatus.SEBAGIAN] };
      } else {
        where.status = status;
      }
    }
    if (recurring === 'true') where.isRecurring = true;
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { referenceNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [manualCashflows, allManualCashflows, allPayments] = await Promise.all([
      prisma.cashflow.findMany({
        where,
        include: {
          createdBy: { select: { id: true, name: true } },
          installments: {
            include: {
              createdBy: { select: { id: true, name: true } },
            },
            orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
          },
        },
        orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.cashflow.findMany({
        select: { type: true, status: true, amount: true, paidAmount: true, balanceAmount: true },
      }),
      prisma.payment.findMany({
        include: {
          invoice: {
            select: {
              id: true,
              invoiceNumber: true,
              customer: { select: { name: true, code: true } },
            },
          },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: { paymentDate: 'desc' },
      }),
    ]);

    // Ubah pembayaran faktur menjadi entri pemasukan kas terpadu
    const mappedPayments = allPayments.map((p) => ({
      id: p.id,
      code: p.paymentNumber,
      type: CashflowType.PEMASUKAN,
      category: 'Pembayaran Faktur',
      title: `Pembayaran Faktur ${p.invoice?.invoiceNumber || '-'} — ${p.invoice?.customer?.name || 'Pelanggan'}`,
      amount: p.amount,
      paidAmount: p.amount,
      balanceAmount: 0,
      installments: [],
      transactionDate: p.paymentDate,
      paidAt: p.paymentDate,
      status: CashflowStatus.SUDAH_BAYAR,
      paymentMethod: p.paymentMethod,
      referenceNumber: p.referenceNumber || p.invoice?.invoiceNumber || null,
      notes: p.notes,
      isRecurring: false,
      recurringInterval: RecurringInterval.NONE,
      billingDay: null,
      nextBillingDate: null,
      createdBy: p.createdBy,
      source: 'INVOICE_PAYMENT' as const,
      invoiceNumber: p.invoice?.invoiceNumber || null,
    }));

    // Filter pembayaran faktur sesuai query parameter aktif
    const shouldIncludePayments =
      (!type || type === 'ALL' || type === CashflowType.PEMASUKAN) &&
      (!status || status === 'ALL' || status === CashflowStatus.SUDAH_BAYAR) &&
      recurring !== 'true';

    const filteredPayments = shouldIncludePayments
      ? mappedPayments.filter((p) => {
          if (!search) return true;
          const q = search.toLowerCase();
          return (
            p.code.toLowerCase().includes(q) ||
            p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.referenceNumber || '').toLowerCase().includes(q)
          );
        })
      : [];

    const cashflows = [
      ...manualCashflows.map((c) => {
        const { paidAmount, balanceAmount } = getCashflowPaymentBreakdown(c);
        return {
          ...c,
          paidAmount,
          balanceAmount,
          source: 'CASHFLOW' as const,
        };
      }),
      ...filteredPayments,
    ].sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());

    let totalPemasukan = allPayments.reduce((sum, p) => sum + p.amount, 0);
    let totalPengeluaran = 0;
    let belumBayarPengeluaran = 0;
    let belumBayarPemasukan = 0;

    for (const c of allManualCashflows) {
      const { paidAmount, balanceAmount } = getCashflowPaymentBreakdown(c);
      if (c.type === CashflowType.PEMASUKAN) {
        totalPemasukan += paidAmount;
        belumBayarPemasukan += balanceAmount;
      } else {
        totalPengeluaran += paidAmount;
        belumBayarPengeluaran += balanceAmount;
      }
    }

    return NextResponse.json({
      cashflows,
      summary: {
        totalPemasukan,
        totalPengeluaran,
        saldoBersih: totalPemasukan - totalPengeluaran,
        belumBayarPengeluaran,
        belumBayarPemasukan,
      },
    });
  } catch (error) {
    console.error('Cashflows GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat data kas & keuangan.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const {
      type,
      category,
      title,
      amount,
      paidAmount: rawPaidAmount,
      transactionDate,
      status,
      paymentMethod,
      referenceNumber,
      notes,
      isRecurring,
      recurringInterval,
      billingDay,
      nextBillingDate,
    } = body;

    const totalAmount = Number(amount);
    if (!type || !title || isNaN(totalAmount) || totalAmount <= 0) {
      return NextResponse.json(
        { error: 'Jenis transaksi, judul, dan nominal lebih dari 0 wajib diisi.' },
        { status: 400 }
      );
    }

    const parsedDate = transactionDate ? new Date(transactionDate) : new Date();
    const isIncome = type === CashflowType.PEMASUKAN;

    let finalStatus: CashflowStatus = CashflowStatus.BELUM_BAYAR;
    let finalPaidAmount = 0;
    let finalBalanceAmount = totalAmount;

    if (status === 'SUDAH_BAYAR') {
      finalStatus = CashflowStatus.SUDAH_BAYAR;
      finalPaidAmount = totalAmount;
      finalBalanceAmount = 0;
    } else if (status === 'SEBAGIAN') {
      if (!isIncome) {
        return NextResponse.json(
          { error: 'Pembayaran sebagian saat ini hanya didukung untuk Pemasukan.' },
          { status: 400 }
        );
      }
      const parsedPaid = Number(rawPaidAmount);
      if (isNaN(parsedPaid) || parsedPaid <= 0 || parsedPaid >= totalAmount) {
        return NextResponse.json(
          { error: 'Nominal pembayaran sebagian harus lebih dari 0 dan kurang dari total nominal.' },
          { status: 400 }
        );
      }
      finalStatus = CashflowStatus.SEBAGIAN;
      finalPaidAmount = parsedPaid;
      finalBalanceAmount = Math.max(0, totalAmount - parsedPaid);
    }

    const recurringEnabled = Boolean(isRecurring) && recurringInterval && recurringInterval !== 'NONE';
    const parsedBillingDay =
      recurringEnabled && billingDay !== undefined && billingDay !== null && billingDay !== ''
        ? Math.min(31, Math.max(1, Number(billingDay)))
        : null;
    const computedNextBilling = recurringEnabled
      ? nextBillingDate
        ? new Date(nextBillingDate)
        : calculateNextBillingDate(parsedDate, recurringInterval, parsedBillingDay)
      : null;

    const yearMonth = parsedDate.toISOString().slice(0, 7).replace('-', '');
    const count = await prisma.cashflow.count();
    const prefix = type === 'PEMASUKAN' ? 'IN' : 'OUT';
    const code = `KAS-${prefix}-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    const cashflow = await prisma.$transaction(async (tx) => {
      const created = await tx.cashflow.create({
        data: {
          code,
          type: type as CashflowType,
          category: category || 'Operasional',
          title: title.trim(),
          amount: totalAmount,
          paidAmount: finalPaidAmount,
          balanceAmount: finalBalanceAmount,
          transactionDate: parsedDate,
          paidAt: finalPaidAmount > 0 ? new Date() : null,
          status: finalStatus,
          paymentMethod: (paymentMethod as PaymentMethod) || PaymentMethod.TRANSFER_BANK,
          referenceNumber: referenceNumber || null,
          notes: notes || null,
          isRecurring: recurringEnabled,
          recurringInterval: recurringEnabled ? (recurringInterval as RecurringInterval) : RecurringInterval.NONE,
          billingDay: parsedBillingDay,
          nextBillingDate: computedNextBilling,
          createdById: user.id,
        },
      });

      // Jika pemasukan langsung dicatat dengan pembayaran sebagian, simpan cicilan awal
      if (isIncome && finalStatus === CashflowStatus.SEBAGIAN && finalPaidAmount > 0) {
        await tx.cashflowPayment.create({
          data: {
            cashflowId: created.id,
            amount: finalPaidAmount,
            paymentDate: parsedDate,
            paymentMethod: (paymentMethod as PaymentMethod) || PaymentMethod.TRANSFER_BANK,
            referenceNumber: referenceNumber || null,
            notes: 'Pembayaran sebagian awal saat pencatatan pemasukan',
            createdById: user.id,
          },
        });
      }

      return tx.cashflow.findUnique({
        where: { id: created.id },
        include: {
          createdBy: { select: { id: true, name: true } },
          installments: {
            include: { createdBy: { select: { id: true, name: true } } },
            orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
          },
        },
      });
    });

    if (cashflow) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'CREATE_CASHFLOW',
          entity: 'Cashflow',
          entityId: cashflow.id,
          details: `Mencatat ${cashflow.type} "${cashflow.title}" (${cashflow.code}) sebesar Rp ${cashflow.amount.toLocaleString('id-ID')}${
            finalStatus === CashflowStatus.SEBAGIAN
              ? ` (dibayar sebagian Rp ${finalPaidAmount.toLocaleString('id-ID')})`
              : ''
          }.`,
        },
      });
    }

    return NextResponse.json({ success: true, cashflow }, { status: 201 });
  } catch (error) {
    console.error('Cashflow POST error:', error);
    return NextResponse.json({ error: 'Gagal menyimpan transaksi kas.' }, { status: 500 });
  }
}
