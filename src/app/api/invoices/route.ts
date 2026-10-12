import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateFinancialTotals } from '@/lib/financial';
import { InvoiceStatus } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const filter = searchParams.get('filter'); // 'outstanding' atau 'overdue'
    const customerId = searchParams.get('customerId');
    const search = searchParams.get('q');

    const now = new Date();
    const where: any = {};

    if (filter === 'outstanding') {
      // Piutang belum dibayar (status bukan LUNAS atau DIBATALKAN)
      where.status = { in: [InvoiceStatus.DRAFT, InvoiceStatus.TERKIRIM, InvoiceStatus.SEBAGIAN, InvoiceStatus.JATUH_TEMPO] };
      where.balanceAmount = { gt: 0 };
    } else if (filter === 'overdue') {
      // Jatuh tempo terlewat (dueDate < now dan balanceAmount > 0)
      where.dueDate = { lt: now };
      where.balanceAmount = { gt: 0 };
      where.status = { notIn: [InvoiceStatus.LUNAS, InvoiceStatus.DIBATALKAN] };
    } else if (status && status !== 'ALL') {
      where.status = status;
    }

    if (customerId) where.customerId = customerId;
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, code: true, email: true, phone: true } },
        createdBy: { select: { id: true, name: true } },
        items: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ invoices });
  } catch (error) {
    console.error('Invoices GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat faktur.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const {
      customerId,
      quotationId,
      issueDate,
      dueDate,
      status,
      items,
      discountAmount,
      taxRate,
      notes,
      terms,
    } = body;

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Pelanggan dan minimal satu item faktur wajib diisi.' },
        { status: 400 }
      );
    }

    const company = await prisma.companySetting.findUnique({ where: { id: 'default' } });

    const calc = calculateFinancialTotals(
      items,
      'FIXED',
      discountAmount || 0,
      taxRate !== undefined ? taxRate : 11
    );

    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await prisma.invoice.count();
    const invoiceNumber = body.invoiceNumber || `INV-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        customerId,
        quotationId: quotationId || null,
        issueDate: issueDate ? new Date(issueDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        status: status || InvoiceStatus.DRAFT,
        subtotal: calc.subtotal,
        discountAmount: calc.discountAmount,
        taxRate: calc.taxRate,
        taxAmount: calc.taxAmount,
        totalAmount: calc.totalAmount,
        paidAmount: 0,
        balanceAmount: calc.totalAmount,
        notes: notes || null,
        terms: terms || company?.termsInvoice || '',
        createdById: user.id,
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
      include: {
        customer: true,
        items: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_INVOICE',
        entity: 'Invoice',
        entityId: invoice.id,
        details: `Membuat Faktur ${invoice.invoiceNumber} untuk ${invoice.customer.name} (Total: Rp ${invoice.totalAmount.toLocaleString('id-ID')}).`,
      },
    });

    return NextResponse.json({ success: true, invoice }, { status: 201 });
  } catch (error) {
    console.error('Invoice POST error:', error);
    return NextResponse.json({ error: 'Gagal membuat faktur baru.' }, { status: 500 });
  }
}
