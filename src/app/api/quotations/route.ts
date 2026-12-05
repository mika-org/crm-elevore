import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateFinancialTotals } from '@/lib/financial';
import { QuotationStatus } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const customerId = searchParams.get('customerId');
    const search = searchParams.get('q');

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (customerId) where.customerId = customerId;
    if (search) {
      where.OR = [
        { quotationNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const quotations = await prisma.quotation.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, code: true, email: true, phone: true } },
        createdBy: { select: { id: true, name: true } },
        items: true,
        _count: { select: { invoices: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ quotations });
  } catch (error) {
    console.error('Quotations GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat surat penawaran.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const {
      customerId,
      dealId,
      date,
      validUntil,
      status,
      items,
      discountType,
      discountValue,
      taxRate,
      notes,
      terms,
    } = body;

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Pelanggan dan minimal satu item penawaran wajib diisi.' },
        { status: 400 }
      );
    }

    // Ambil pengaturan perusahaan untuk default terms & default PPN
    const company = await prisma.companySetting.findFirst();
    const finalTerms = terms || company?.termsQuotation || '';

    const effectiveTaxRate =
      taxRate !== undefined && taxRate !== null && taxRate !== ''
        ? Math.min(100, Math.max(0, Number(taxRate)))
        : (company?.defaultTaxRate ?? 11);

    // Perhitungan finansial di sisi server
    const calc = calculateFinancialTotals(
      items,
      discountType || 'FIXED',
      discountValue || 0,
      Number.isFinite(effectiveTaxRate) ? effectiveTaxRate : 11
    );

    // Format nomor penawaran: SP-YYYYMM-XXXX
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await prisma.quotation.count();
    const quotationNumber = body.quotationNumber || `SP-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    const quotation = await prisma.quotation.create({
      data: {
        quotationNumber,
        customerId,
        dealId: dealId || null,
        date: date ? new Date(date) : new Date(),
        validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        status: status || QuotationStatus.DRAFT,
        subtotal: calc.subtotal,
        discountType: discountType || 'FIXED',
        discountValue: Number(discountValue) || 0,
        discountAmount: calc.discountAmount,
        taxRate: calc.taxRate,
        taxAmount: calc.taxAmount,
        totalAmount: calc.totalAmount,
        notes: notes || null,
        terms: finalTerms,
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
        action: 'CREATE_QUOTATION',
        entity: 'Quotation',
        entityId: quotation.id,
        details: `Membuat surat penawaran ${quotation.quotationNumber} untuk ${quotation.customer.name} (Total: Rp ${quotation.totalAmount.toLocaleString('id-ID')}).`,
      },
    });

    return NextResponse.json({ success: true, quotation }, { status: 201 });
  } catch (error) {
    console.error('Quotation POST error:', error);
    return NextResponse.json({ error: 'Gagal membuat surat penawaran baru.' }, { status: 500 });
  }
}
