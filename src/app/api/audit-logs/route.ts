import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(10, Number(searchParams.get('limit')) || 50));
    const entity = searchParams.get('entity');

    const where: any = {};
    if (entity && entity !== 'ALL') where.entity = entity;

    const logs = await prisma.auditLog.findMany({
      where,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return NextResponse.json({ logs });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat riwayat aktivitas.' }, { status: 500 });
  }
}
