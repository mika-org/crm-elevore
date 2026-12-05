import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateFinancialTotals, calculateNextBillingDate } from '@/lib/financial';
import { InvoiceStatus, PaymentMethod, RecurringInterval } from '@prisma/client';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: { include: { contacts: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        items: true,
        payments: {
          include: { createdBy: { select: { name: true } }, proofFile: true },
          orderBy: { paymentDate: 'desc' },
        },
        quotation: true,
      },
    });

    if (!invoice) return NextResponse.json({ error: 'Faktur tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ invoice });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat faktur.' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Faktur tidak ditemukan.' }, { status: 404 });

    // Jika hanya memperbarui status
    if (body.status && !body.items) {
      let updated;
      if (body.status === InvoiceStatus.LUNAS && existing.balanceAmount > 0) {
        const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
        const payCount = await prisma.payment.count();
        const paymentNumber = `PAY-${yearMonth}-${String(payCount + 1).padStart(4, '0')}`;

        updated = await prisma.$transaction(async (tx) => {
          await tx.payment.create({
            data: {
              paymentNumber,
              invoiceId: id,
              amount: existing.balanceAmount,
              paymentDate: new Date(),
              paymentMethod: PaymentMethod.TRANSFER_BANK,
              referenceNumber: existing.invoiceNumber,
              notes: `Pelunasan otomatis saat status faktur ${existing.invoiceNumber} diubah menjadi LUNAS.`,
              createdById: user.id,
            },
          });

          return tx.invoice.update({
            where: { id },
            data: {
              status: InvoiceStatus.LUNAS,
              paidAmount: existing.totalAmount,
              balanceAmount: 0,
            },
          });
        });
      } else {
        updated = await prisma.invoice.update({
          where: { id },
          data: { status: body.status },
        });
      }

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'UPDATE_INVOICE_STATUS',
          entity: 'Invoice',
          entityId: id,
          details: `Mengubah status faktur ${updated.invoiceNumber} menjadi ${updated.status}.`,
        },
      });

      return NextResponse.json({ success: true, invoice: updated });
    }

    const items = body.items || [];
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Minimal satu item faktur wajib diisi.' },
        { status: 400 }
      );
    }

    const parsedTaxRate =
      body.taxRate !== undefined && body.taxRate !== null && body.taxRate !== ''
        ? Math.min(100, Math.max(0, Number(body.taxRate)))
        : existing.taxRate;

    const calc = calculateFinancialTotals(
      items,
      'FIXED',
      body.discountAmount !== undefined && body.discountAmount !== ''
        ? Number(body.discountAmount)
        : existing.discountAmount,
      Number.isFinite(parsedTaxRate) ? parsedTaxRate : existing.taxRate
    );

    const paidAmount = existing.paidAmount;
    const balanceAmount = Math.max(0, calc.totalAmount - paidAmount);

    const parsedIssueDate = body.issueDate ? new Date(body.issueDate) : existing.issueDate;
    const recurringEnabled =
      body.isRecurring !== undefined
        ? Boolean(body.isRecurring) &&
          (body.recurringInterval || existing.recurringInterval) !== 'NONE'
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
        : existing.nextBillingDate && body.recurringInterval === existing.recurringInterval && body.billingDay === existing.billingDay
          ? existing.nextBillingDate
          : calculateNextBillingDate(parsedIssueDate, finalInterval, finalBillingDay)
      : null;

    await prisma.invoiceItem.deleteMany({ where: { invoiceId: id } });

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        customerId: body.customerId || existing.customerId,
        issueDate: parsedIssueDate,
        dueDate: body.dueDate ? new Date(body.dueDate) : existing.dueDate,
        status: body.status || existing.status,
        subtotal: calc.subtotal,
        discountAmount: calc.discountAmount,
        taxRate: calc.taxRate,
        taxAmount: calc.taxAmount,
        totalAmount: calc.totalAmount,
        balanceAmount,
        notes: body.notes !== undefined ? body.notes : existing.notes,
        terms: body.terms !== undefined ? body.terms : existing.terms,
        isRecurring: recurringEnabled,
        recurringInterval: finalInterval,
        billingDay: finalBillingDay,
        nextBillingDate: finalNextBillingDate,
        items: {
          create: calc.items.map((it) => ({
            productId: it.productId || null,
            name: it.name,
            description: it.description || null,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discount: it.discount || 0,
            total: it.total,
          })),
        },
      },
      include: { items: true, customer: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_INVOICE',
        entity: 'Invoice',
        entityId: id,
        details: `Memperbarui faktur ${updated.invoiceNumber}. Total: Rp ${updated.totalAmount.toLocaleString('id-ID')}.`,
      },
    });

    return NextResponse.json({ success: true, invoice: updated });
  } catch (error) {
    console.error('Update invoice error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui faktur.' }, { status: 500 });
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
    const deleted = await prisma.invoice.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_INVOICE',
        entity: 'Invoice',
        entityId: id,
        details: `Menghapus faktur ${deleted.invoiceNumber}.`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal menghapus faktur.' }, { status: 500 });
  }
}
