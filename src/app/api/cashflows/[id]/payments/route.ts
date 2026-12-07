import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { getCashflowPaymentBreakdown } from '@/lib/financial';
import { CashflowStatus, CashflowType, PaymentMethod } from '@prisma/client';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const body = await request.json();
    const { amount, paymentDate, paymentMethod, referenceNumber, notes } = body;

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { error: 'Nominal pembayaran harus lebih dari 0.' },
        { status: 400 }
      );
    }

    const existing = await prisma.cashflow.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
    }

    if (existing.type !== CashflowType.PEMASUKAN) {
      return NextResponse.json(
        { error: 'Pembayaran sebagian saat ini hanya didukung untuk transaksi Pemasukan.' },
        { status: 400 }
      );
    }

    const { paidAmount: currentPaid, balanceAmount: currentBalance } =
      getCashflowPaymentBreakdown(existing);

    if (currentBalance <= 0 || existing.status === CashflowStatus.SUDAH_BAYAR) {
      return NextResponse.json(
        { error: 'Transaksi pemasukan ini sudah lunas.' },
        { status: 400 }
      );
    }

    if (numAmount > currentBalance) {
      return NextResponse.json(
        {
          error: `Nominal melebihi sisa tagihan sebesar Rp ${Math.round(currentBalance).toLocaleString('id-ID')}.`,
        },
        { status: 400 }
      );
    }

    const parsedPayDate = paymentDate ? new Date(paymentDate) : new Date();
    const newPaidAmount = currentPaid + numAmount;
    const newBalanceAmount = Math.max(0, existing.amount - newPaidAmount);
    const newStatus: CashflowStatus =
      newBalanceAmount <= 0 ? CashflowStatus.SUDAH_BAYAR : CashflowStatus.SEBAGIAN;

    const result = await prisma.$transaction(async (tx) => {
      const installment = await tx.cashflowPayment.create({
        data: {
          cashflowId: id,
          amount: numAmount,
          paymentDate: parsedPayDate,
          paymentMethod: (paymentMethod as PaymentMethod) || existing.paymentMethod || PaymentMethod.TRANSFER_BANK,
          referenceNumber: referenceNumber || null,
          notes: notes || null,
          createdById: user.id,
        },
        include: {
          createdBy: { select: { id: true, name: true } },
        },
      });

      const updatedCashflow = await tx.cashflow.update({
        where: { id },
        data: {
          paidAmount: newPaidAmount,
          balanceAmount: newBalanceAmount,
          status: newStatus,
          paidAt: parsedPayDate,
        },
        include: {
          createdBy: { select: { id: true, name: true } },
          installments: {
            include: { createdBy: { select: { id: true, name: true } } },
            orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
          },
        },
      });

      return { installment, cashflow: updatedCashflow };
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_CASHFLOW_PAYMENT',
        entity: 'Cashflow',
        entityId: id,
        details: `Mencatat pembayaran ${
          newStatus === CashflowStatus.SUDAH_BAYAR ? 'pelunasan' : 'sebagian'
        } sebesar Rp ${numAmount.toLocaleString('id-ID')} untuk pemasukan ${existing.code} ("${existing.title}"). Sisa: Rp ${Math.round(newBalanceAmount).toLocaleString('id-ID')}.`,
      },
    });

    return NextResponse.json(
      { success: true, installment: result.installment, cashflow: result.cashflow },
      { status: 201 }
    );
  } catch (error) {
    console.error('Cashflow payment POST error:', error);
    return NextResponse.json(
      { error: 'Gagal mencatat pembayaran pemasukan.' },
      { status: 500 }
    );
  }
}
