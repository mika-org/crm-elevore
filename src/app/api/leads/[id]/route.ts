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
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        activities: { include: { user: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
        convertedCustomer: true,
      },
    });

    if (!lead) return NextResponse.json({ error: 'Prospek tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ lead });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat prospek.' }, { status: 500 });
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

    const updated = await prisma.lead.update({
      where: { id },
      data: {
        title: body.title,
        company: body.company,
        contactName: body.contactName,
        email: body.email,
        phone: body.phone,
        status: body.status,
        source: body.source,
        estimatedValue: Number(body.estimatedValue) || 0,
        notes: body.notes,
        assignedToId: body.assignedToId || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_LEAD',
        entity: 'Lead',
        entityId: id,
        details: `Memperbarui data prospek: "${updated.title}". Status: ${updated.status}.`,
      },
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memperbarui prospek.' }, { status: 500 });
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
    const deleted = await prisma.lead.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_LEAD',
        entity: 'Lead',
        entityId: id,
        details: `Menghapus prospek: "${deleted.title}".`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal menghapus prospek.' }, { status: 500 });
  }
}
