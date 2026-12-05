import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateNextBillingDate } from '@/lib/financial';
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
    if (status && status !== 'ALL') where.status = status;
    if (recurring === 'true') where.isRecurring = true;
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { referenceNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [cashflows, allCashflows] = await Promise.all([
      prisma.cashflow.findMany({
        where,
        include: {
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.cashflow.findMany({
        select: { type: true, status: true, amount: true },
      }),
    ]);

    let totalPemasukan = 0;
    let totalPengeluaran = 0;
    let belumBayarPengeluaran = 0;
    let belumBayarPemasukan = 0;

    for (const c of allCashflows) {
      if (c.type === CashflowType.PEMASUKAN) {
        if (c.status === CashflowStatus.SUDAH_BAYAR) totalPemasukan += c.amount;
        else belumBayarPemasukan += c.amount;
      } else {
        if (c.status === CashflowStatus.SUDAH_BAYAR) totalPengeluaran += c.amount;
        else belumBayarPengeluaran += c.amount;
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

    if (!type || !title || Number(amount) <= 0) {
      return NextResponse.json(
        { error: 'Jenis transaksi, judul, dan nominal lebih dari 0 wajib diisi.' },
        { status: 400 }
      );
    }

    const parsedDate = transactionDate ? new Date(transactionDate) : new Date();
    const finalStatus: CashflowStatus =
      status === 'SUDAH_BAYAR' ? CashflowStatus.SUDAH_BAYAR : CashflowStatus.BELUM_BAYAR;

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

    const cashflow = await prisma.cashflow.create({
      data: {
        code,
        type: type as CashflowType,
        category: category || 'Operasional',
        title: title.trim(),
        amount: Number(amount),
        transactionDate: parsedDate,
        paidAt: finalStatus === CashflowStatus.SUDAH_BAYAR ? new Date() : null,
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
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_CASHFLOW',
        entity: 'Cashflow',
        entityId: cashflow.id,
        details: `Mencatat ${cashflow.type} "${cashflow.title}" (${cashflow.code}) sebesar Rp ${cashflow.amount.toLocaleString('id-ID')}.`,
      },
    });

    return NextResponse.json({ success: true, cashflow }, { status: 201 });
  } catch (error) {
    console.error('Cashflow POST error:', error);
    return NextResponse.json({ error: 'Gagal menyimpan transaksi kas.' }, { status: 500 });
  }
}
