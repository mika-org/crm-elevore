import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateNextBillingDate } from '@/lib/financial';
import { CashflowStatus, RecurringInterval } from '@prisma/client';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    let body: { cashflowId?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const now = new Date();
    const where: any = {
      isRecurring: true,
      recurringInterval: { not: RecurringInterval.NONE },
    };

    if (body.cashflowId) {
      where.id = body.cashflowId;
    } else {
      where.nextBillingDate = { lte: now };
    }

    const templates = await prisma.cashflow.findMany({ where });

    if (templates.length === 0) {
      return NextResponse.json({
        success: true,
        generatedCount: 0,
        cashflows: [],
        message: 'Tidak ada transaksi berulang yang jatuh tempo saat ini.',
      });
    }

    const createdItems = [];
    let currentCount = await prisma.cashflow.count();

    for (const tpl of templates) {
      currentCount += 1;
      const txDate = tpl.nextBillingDate ? new Date(tpl.nextBillingDate) : now;
      const nextDate = calculateNextBillingDate(
        txDate,
        tpl.recurringInterval,
        tpl.billingDay
      );
      const yearMonth = txDate.toISOString().slice(0, 7).replace('-', '');
      const prefix = tpl.type === 'PEMASUKAN' ? 'IN' : 'OUT';
      const code = `KAS-${prefix}-${yearMonth}-${String(currentCount).padStart(4, '0')}`;

      const created = await prisma.$transaction(async (tx) => {
        // Nonaktifkan flag recurring pada siklus sebelumnya agar tidak ter-generate ganda
        await tx.cashflow.update({
          where: { id: tpl.id },
          data: {
            isRecurring: false,
            nextBillingDate: null,
          },
        });

        // Terbitkan siklus baru dengan mewarisi seluruh pengaturan transaksi & recurring sebelumnya
        return tx.cashflow.create({
          data: {
            code,
            type: tpl.type,
            category: tpl.category,
            title: tpl.title,
            amount: tpl.amount,
            paidAmount: 0,
            balanceAmount: tpl.amount,
            transactionDate: txDate,
            status: CashflowStatus.BELUM_BAYAR,
            paidAt: null,
            paymentMethod: tpl.paymentMethod,
            referenceNumber: tpl.referenceNumber,
            notes: tpl.notes,
            isRecurring: true,
            recurringInterval: tpl.recurringInterval,
            billingDay: tpl.billingDay,
            nextBillingDate: nextDate,
            parentCashflowId: tpl.id,
            createdById: user.id,
          },
        });
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'GENERATE_RECURRING_CASHFLOW',
          entity: 'Cashflow',
          entityId: created.id,
          details: `Menerbitkan transaksi berulang ${created.code} ("${created.title}") mengikuti pengaturan ${tpl.code}.`,
        },
      });

      createdItems.push(created);
    }

    return NextResponse.json({
      success: true,
      generatedCount: createdItems.length,
      cashflows: createdItems,
    });
  } catch (error) {
    console.error('Generate recurring cashflow error:', error);
    return NextResponse.json(
      { error: 'Gagal menerbitkan transaksi berulang.' },
      { status: 500 }
    );
  }
}
