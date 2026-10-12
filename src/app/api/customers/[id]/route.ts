import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        contacts: true,
        deals: { orderBy: { createdAt: 'desc' } },
        quotations: { orderBy: { createdAt: 'desc' } },
        invoices: {
          include: { payments: true },
          orderBy: { createdAt: 'desc' },
        },
        activities: { include: { user: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
        files: true,
      },
    });

    if (!customer) return NextResponse.json({ error: 'Pelanggan tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat detail pelanggan.' }, { status: 500 });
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

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        name: body.name,
        company: body.company,
        email: body.email,
        phone: body.phone,
        address: body.address,
        city: body.city,
        taxNumber: body.taxNumber,
        status: body.status,
        notes: body.notes,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_CUSTOMER',
        entity: 'Customer',
        entityId: id,
        details: `Memperbarui data pelanggan [${updated.code}] ${updated.name}.`,
      },
    });

    return NextResponse.json({ success: true, customer: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memperbarui pelanggan.' }, { status: 500 });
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
    const deleted = await prisma.customer.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_CUSTOMER',
        entity: 'Customer',
        entityId: id,
        details: `Menghapus pelanggan [${deleted.code}] ${deleted.name}.`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal menghapus pelanggan.' }, { status: 500 });
  }
}
