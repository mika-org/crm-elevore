import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { PipelineStage } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const stage = searchParams.get('stage');

    const where: any = {};
    if (stage && stage !== 'ALL') where.stage = stage;

    const deals = await prisma.deal.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, code: true, company: true } },
        assignedTo: { select: { id: true, name: true } },
        _count: { select: { quotations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Grouping per stage untuk kemudahan rendering Kanban board
    const stages = Object.values(PipelineStage);
    const pipelineData = stages.map((stg) => {
      const items = deals.filter((d) => d.stage === stg);
      const totalValue = items.reduce((sum, item) => sum + item.value, 0);
      return {
        stage: stg,
        count: items.length,
        totalValue,
        deals: items,
      };
    });

    return NextResponse.json({ deals, pipelineData });
  } catch (error) {
    console.error('Deals GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat alur penjualan.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const { title, customerId, value, stage, probability, closeDate, notes, assignedToId } = body;

    if (!title || !customerId) {
      return NextResponse.json({ error: 'Judul peluang dan pelanggan wajib diisi.' }, { status: 400 });
    }

    const deal = await prisma.deal.create({
      data: {
        title,
        customerId,
        value: Number(value) || 0,
        stage: stage || PipelineStage.PROSPEK,
        probability: Number(probability) || 20,
        closeDate: closeDate ? new Date(closeDate) : null,
        notes: notes || null,
        assignedToId: assignedToId || user.id,
      },
      include: {
        customer: true,
        assignedTo: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_DEAL',
        entity: 'Deal',
        entityId: deal.id,
        details: `Membuat peluang baru: "${deal.title}" untuk ${deal.customer.name} (Rp ${deal.value.toLocaleString('id-ID')}).`,
      },
    });

    return NextResponse.json({ success: true, deal }, { status: 201 });
  } catch (error) {
    console.error('Deal POST error:', error);
    return NextResponse.json({ error: 'Gagal membuat peluang alur penjualan.' }, { status: 500 });
  }
}
