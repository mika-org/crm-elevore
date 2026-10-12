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
    const deal = await prisma.deal.findUnique({
      where: { id },
      include: {
        customer: true,
        assignedTo: true,
        quotations: true,
        activities: { include: { user: { select: { name: true } } } },
      },
    });

    if (!deal) return NextResponse.json({ error: 'Peluang tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ deal });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat peluang.' }, { status: 500 });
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

    const updated = await prisma.deal.update({
      where: { id },
      data: {
        title: body.title,
        value: body.value !== undefined ? Number(body.value) : undefined,
        stage: body.stage,
        probability: body.probability !== undefined ? Number(body.probability) : undefined,
        closeDate: body.closeDate ? new Date(body.closeDate) : undefined,
        notes: body.notes,
        assignedToId: body.assignedToId,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_DEAL',
        entity: 'Deal',
        entityId: id,
        details: `Memperbarui alur penjualan: "${updated.title}". Tahap: ${updated.stage}.`,
      },
    });

    return NextResponse.json({ success: true, deal: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memperbarui alur penjualan.' }, { status: 500 });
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
    const deleted = await prisma.deal.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_DEAL',
        entity: 'Deal',
        entityId: id,
        details: `Menghapus alur penjualan "${deleted.title}".`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal menghapus deal.' }, { status: 500 });
  }
}
