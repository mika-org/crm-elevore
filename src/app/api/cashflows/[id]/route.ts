import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateNextBillingDate } from '@/lib/financial';
import { CashflowStatus, CashflowType, PaymentMethod, RecurringInterval } from '@prisma/client';

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.cashflow.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });

    // Jika hanya ubah status cepat (Belum Bayar <-> Sudah Bayar)
    if (body.status && body.title === undefined && body.amount === undefined) {
      const nextStatus: CashflowStatus =
        body.status === 'SUDAH_BAYAR' ? CashflowStatus.SUDAH_BAYAR : CashflowStatus.BELUM_BAYAR;

      const updated = await prisma.cashflow.update({
        where: { id },
        data: {
          status: nextStatus,
          paidAt: nextStatus === CashflowStatus.SUDAH_BAYAR ? new Date() : null,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'UPDATE_CASHFLOW_STATUS',
          entity: 'Cashflow',
          entityId: id,
          details: `Mengubah status ${updated.code} ("${updated.title}") menjadi ${updated.status}.`,
        },
      });

      return NextResponse.json({ success: true, cashflow: updated });
    }

    const parsedDate = body.transactionDate ? new Date(body.transactionDate) : existing.transactionDate;
    const finalStatus: CashflowStatus =
      body.status !== undefined
        ? body.status === 'SUDAH_BAYAR'
          ? CashflowStatus.SUDAH_BAYAR
          : CashflowStatus.BELUM_BAYAR
        : existing.status;

    const recurringEnabled =
      body.isRecurring !== undefined
        ? Boolean(body.isRecurring) && (body.recurringInterval || existing.recurringInterval) !== 'NONE'
        : existing.isRecurring;
    const finalInterval: RecurringInterval = recurringEnabled
      ? ((body.recurringInterval || existing.recurringInterval || 'MONTHLY') as RecurringInterval)
      : RecurringInterval.NONE;
    const finalBillingDay = recurringEnabled
      ? body.billingDay !== undefined
        ? body.billingDay !== null && body.billingDay !== ''
          ? Math.min(31, Math.max(1, Number(body.billingDay)))
          : null
        : existing.billingDay
      : null;
    const finalNextBillingDate = recurringEnabled
      ? body.nextBillingDate
        ? new Date(body.nextBillingDate)
        : existing.nextBillingDate &&
            body.recurringInterval === existing.recurringInterval &&
            body.billingDay === existing.billingDay
          ? existing.nextBillingDate
          : calculateNextBillingDate(parsedDate, finalInterval, finalBillingDay)
      : null;

    const updated = await prisma.cashflow.update({
      where: { id },
      data: {
        type: (body.type as CashflowType) || existing.type,
        category: body.category !== undefined ? body.category : existing.category,
        title: body.title !== undefined ? body.title.trim() : existing.title,
        amount: body.amount !== undefined ? Number(body.amount) : existing.amount,
        transactionDate: parsedDate,
        status: finalStatus,
        paidAt:
          finalStatus === CashflowStatus.SUDAH_BAYAR
            ? existing.paidAt || new Date()
            : null,
        paymentMethod: (body.paymentMethod as PaymentMethod) || existing.paymentMethod,
        referenceNumber: body.referenceNumber !== undefined ? body.referenceNumber || null : existing.referenceNumber,
        notes: body.notes !== undefined ? body.notes || null : existing.notes,
        isRecurring: recurringEnabled,
        recurringInterval: finalInterval,
        billingDay: finalBillingDay,
        nextBillingDate: finalNextBillingDate,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_CASHFLOW',
        entity: 'Cashflow',
        entityId: id,
        details: `Memperbarui transaksi ${updated.code} ("${updated.title}").`,
      },
    });

    return NextResponse.json({ success: true, cashflow: updated });
  } catch (error) {
    console.error('Cashflow PUT error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui transaksi.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const deleted = await prisma.cashflow.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_CASHFLOW',
        entity: 'Cashflow',
        entityId: id,
        details: `Menghapus transaksi ${deleted.code} ("${deleted.title}").`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Cashflow DELETE error:', error);
    return NextResponse.json({ error: 'Gagal menghapus transaksi.' }, { status: 500 });
  }
}
