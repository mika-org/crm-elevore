import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { InvoiceStatus, PaymentMethod } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const invoiceId = searchParams.get('invoiceId');

    const where: any = {};
    if (invoiceId) where.invoiceId = invoiceId;

    const payments = await prisma.payment.findMany({
      where,
      include: {
        invoice: {
          include: {
            customer: { select: { id: true, name: true, code: true } },
          },
        },
        createdBy: { select: { id: true, name: true } },
        proofFile: true,
      },
      orderBy: { paymentDate: 'desc' },
    });

    return NextResponse.json({ payments });
  } catch (error) {
    console.error('Payments GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat riwayat pembayaran.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const { invoiceId, amount, paymentDate, paymentMethod, referenceNumber, notes, proofFileId } = body;

    const numAmount = Number(amount);
    if (!invoiceId || isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { error: 'Faktur dan nominal pembayaran yang valid wajib diisi.' },
        { status: 400 }
      );
    }

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) {
      return NextResponse.json({ error: 'Faktur tidak ditemukan.' }, { status: 404 });
    }

    // Generate Nomor Pembayaran: PAY-YYYYMM-XXXX
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await prisma.payment.count();
    const paymentNumber = `PAY-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    // Jalankan transaksi database: Simpan Payment & Update status/saldo Invoice
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          paymentNumber,
          invoiceId,
          amount: numAmount,
          paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
          paymentMethod: (paymentMethod as PaymentMethod) || PaymentMethod.TRANSFER_BANK,
          referenceNumber: referenceNumber || null,
          notes: notes || null,
          proofFileId: proofFileId || null,
          createdById: user.id,
        },
      });

      const newPaidAmount = invoice.paidAmount + numAmount;
      const newBalanceAmount = Math.max(0, invoice.totalAmount - newPaidAmount);

      let newStatus: InvoiceStatus = invoice.status;
      if (newBalanceAmount <= 0) {
        newStatus = InvoiceStatus.LUNAS;
      } else if (newPaidAmount > 0) {
        newStatus = InvoiceStatus.SEBAGIAN;
      }

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paidAmount: newPaidAmount,
          balanceAmount: newBalanceAmount,
          status: newStatus,
        },
      });

      return { payment, invoice: updatedInvoice };
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_PAYMENT',
        entity: 'Payment',
        entityId: result.payment.id,
        details: `Mencatat pembayaran ${result.payment.paymentNumber} sebesar Rp ${numAmount.toLocaleString('id-ID')} untuk faktur ${invoice.invoiceNumber}. Status faktur kini: ${result.invoice.status}.`,
      },
    });

    return NextResponse.json({ success: true, payment: result.payment, invoice: result.invoice }, { status: 201 });
  } catch (error) {
    console.error('Payment POST error:', error);
    return NextResponse.json({ error: 'Gagal mencatat pembayaran.' }, { status: 500 });
  }
}
