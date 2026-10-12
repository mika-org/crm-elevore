import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { calculateFinancialTotals } from '@/lib/financial';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        customer: { include: { contacts: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        items: true,
        deal: true,
        invoices: true,
      },
    });

    if (!quotation) return NextResponse.json({ error: 'Surat penawaran tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ quotation });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat surat penawaran.' }, { status: 500 });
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

    const existing = await prisma.quotation.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Surat penawaran tidak ditemukan.' }, { status: 404 });

    // Jika hanya memperbarui status
    if (body.status && !body.items) {
      const updated = await prisma.quotation.update({
        where: { id },
        data: { status: body.status },
      });

      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'UPDATE_QUOTATION_STATUS',
          entity: 'Quotation',
          entityId: id,
          details: `Mengubah status surat penawaran ${updated.quotationNumber} menjadi ${updated.status}.`,
        },
      });

      return NextResponse.json({ success: true, quotation: updated });
    }

    // Jika memperbarui seluruh item & kalkulasi
    const items = body.items || [];
    const calc = calculateFinancialTotals(
      items,
      body.discountType || existing.discountType,
      body.discountValue !== undefined ? body.discountValue : existing.discountValue,
      body.taxRate !== undefined ? body.taxRate : existing.taxRate
    );

    // Hapus item lama, masukkan item baru
    await prisma.quotationItem.deleteMany({ where: { quotationId: id } });

    const updated = await prisma.quotation.update({
      where: { id },
      data: {
        validUntil: body.validUntil ? new Date(body.validUntil) : existing.validUntil,
        status: body.status || existing.status,
        subtotal: calc.subtotal,
        discountType: body.discountType || existing.discountType,
        discountValue: Number(body.discountValue) || 0,
        discountAmount: calc.discountAmount,
        taxRate: calc.taxRate,
        taxAmount: calc.taxAmount,
        totalAmount: calc.totalAmount,
        notes: body.notes !== undefined ? body.notes : existing.notes,
        terms: body.terms !== undefined ? body.terms : existing.terms,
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
        action: 'UPDATE_QUOTATION',
        entity: 'Quotation',
        entityId: id,
        details: `Memperbarui surat penawaran ${updated.quotationNumber}. Total: Rp ${updated.totalAmount.toLocaleString('id-ID')}.`,
      },
    });

    return NextResponse.json({ success: true, quotation: updated });
  } catch (error) {
    console.error('Update quotation error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui penawaran.' }, { status: 500 });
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
    const deleted = await prisma.quotation.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_QUOTATION',
        entity: 'Quotation',
        entityId: id,
        details: `Menghapus surat penawaran ${deleted.quotationNumber}.`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal menghapus penawaran.' }, { status: 500 });
  }
}
