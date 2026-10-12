import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { InvoiceStatus, QuotationStatus } from '@prisma/client';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: { items: true, customer: true },
    });

    if (!quotation) {
      return NextResponse.json({ error: 'Surat penawaran tidak ditemukan.' }, { status: 404 });
    }

    // Ambil default terms invoice dari company settings
    const company = await prisma.companySetting.findUnique({ where: { id: 'default' } });

    // Generate invoice number: INV-YYYYMM-XXXX
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await prisma.invoice.count();
    const invoiceNumber = `INV-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        quotationId: quotation.id,
        customerId: quotation.customerId,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        status: InvoiceStatus.DRAFT,
        subtotal: quotation.subtotal,
        discountAmount: quotation.discountAmount,
        taxRate: quotation.taxRate,
        taxAmount: quotation.taxAmount,
        totalAmount: quotation.totalAmount,
        paidAmount: 0,
        balanceAmount: quotation.totalAmount,
        notes: `Faktur diterbitkan berdasarkan Surat Penawaran ${quotation.quotationNumber}.`,
        terms: company?.termsInvoice || '',
        createdById: user.id,
        items: {
          create: quotation.items.map((item) => ({
            productId: item.productId,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            total: item.total,
          })),
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });

    // Perbarui status penawaran jika masih DRAFT/DIKIRIM
    if (quotation.status !== QuotationStatus.DISETUJUI) {
      await prisma.quotation.update({
        where: { id: quotation.id },
        data: { status: QuotationStatus.DISETUJUI },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CONVERT_QUOTATION_TO_INVOICE',
        entity: 'Invoice',
        entityId: invoice.id,
        details: `Mengonversi penawaran ${quotation.quotationNumber} menjadi Faktur ${invoice.invoiceNumber}.`,
      },
    });

    return NextResponse.json({ success: true, invoice });
  } catch (error) {
    console.error('Convert quotation error:', error);
    return NextResponse.json({ error: 'Gagal mengonversi penawaran menjadi faktur.' }, { status: 500 });
  }
}
