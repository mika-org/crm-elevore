import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateNextBillingDate } from '@/lib/financial';
import { InvoiceStatus, RecurringInterval } from '@prisma/client';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    let body: { invoiceId?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const now = new Date();
    const where: any = {
      isRecurring: true,
      recurringInterval: { not: RecurringInterval.NONE },
      status: { not: InvoiceStatus.DIBATALKAN },
    };

    if (body.invoiceId) {
      where.id = body.invoiceId;
    } else {
      where.nextBillingDate = { lte: now };
    }

    const dueTemplates = await prisma.invoice.findMany({
      where,
      include: {
        items: true,
        customer: true,
      },
    });

    if (dueTemplates.length === 0) {
      return NextResponse.json({
        success: true,
        generatedCount: 0,
        invoices: [],
        message: 'Tidak ada tagihan berulang yang jatuh tempo saat ini.',
      });
    }

    const createdInvoices = [];
    let currentCount = await prisma.invoice.count();

    for (const tpl of dueTemplates) {
      currentCount += 1;
      const issueDate = tpl.nextBillingDate ? new Date(tpl.nextBillingDate) : now;
      const termMs = Math.max(
        24 * 60 * 60 * 1000,
        new Date(tpl.dueDate).getTime() - new Date(tpl.issueDate).getTime()
      );
      const dueDate = new Date(issueDate.getTime() + termMs);
      const nextDate = calculateNextBillingDate(
        issueDate,
        tpl.recurringInterval,
        tpl.billingDay
      );

      const yearMonth = issueDate.toISOString().slice(0, 7).replace('-', '');
      const invoiceNumber = `INV-${yearMonth}-${String(currentCount).padStart(4, '0')}`;

      const newInvoice = await prisma.$transaction(async (tx) => {
        // Pindahkan jadwal aktif recurring ke faktur siklus terbaru agar tidak terbit ganda
        await tx.invoice.update({
          where: { id: tpl.id },
          data: {
            isRecurring: false,
            nextBillingDate: null,
          },
        });

        // Terbitkan faktur siklus baru dengan mewarisi seluruh pengaturan faktur & recurring sebelumnya
        return tx.invoice.create({
          data: {
            invoiceNumber,
            customerId: tpl.customerId,
            issueDate,
            dueDate,
            status: InvoiceStatus.TERKIRIM,
            subtotal: tpl.subtotal,
            discountAmount: tpl.discountAmount,
            taxRate: tpl.taxRate,
            taxAmount: tpl.taxAmount,
            totalAmount: tpl.totalAmount,
            paidAmount: 0,
            balanceAmount: tpl.totalAmount,
            notes: tpl.notes,
            terms: tpl.terms,
            isRecurring: true,
            recurringInterval: tpl.recurringInterval,
            billingDay: tpl.billingDay,
            nextBillingDate: nextDate,
            parentInvoiceId: tpl.id,
            createdById: user.id,
            items: {
              create: tpl.items.map((it) => ({
                productId: it.productId,
                name: it.name,
                description: it.description,
                quantity: it.quantity,
                unitPrice: it.unitPrice,
                discount: it.discount,
                total: it.total,
              })),
            },
          },
          include: { customer: true, items: true },
        });
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'GENERATE_RECURRING_INVOICE',
          entity: 'Invoice',
          entityId: newInvoice.id,
          details: `Menerbitkan faktur berulang ${newInvoice.invoiceNumber} mengikuti pengaturan ${tpl.invoiceNumber} untuk ${tpl.customer.name}.`,
        },
      });

      createdInvoices.push(newInvoice);
    }

    return NextResponse.json({
      success: true,
      generatedCount: createdInvoices.length,
      invoices: createdInvoices,
    });
  } catch (error) {
    console.error('Generate recurring invoice error:', error);
    return NextResponse.json(
      { error: 'Gagal menerbitkan faktur berulang.' },
      { status: 500 }
    );
  }
}
