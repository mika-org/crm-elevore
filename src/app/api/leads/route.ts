import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('q');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { contactName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        convertedCustomer: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ leads });
  } catch (error) {
    console.error('Leads GET error:', error);
    return NextResponse.json({ error: 'Gagal mengambil data prospek.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const { title, company, contactName, email, phone, status, source, estimatedValue, notes, assignedToId } = body;

    if (!title || !contactName) {
      return NextResponse.json({ error: 'Judul prospek dan nama kontak wajib diisi.' }, { status: 400 });
    }

    const lead = await prisma.lead.create({
      data: {
        title,
        company: company || null,
        contactName,
        email: email || null,
        phone: phone || null,
        status: status || 'BARU',
        source: source || 'LANGSUNG',
        estimatedValue: Number(estimatedValue) || 0,
        notes: notes || null,
        assignedToId: assignedToId || user.id,
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_LEAD',
        entity: 'Lead',
        entityId: lead.id,
        details: `Membuat prospek baru: "${lead.title}" untuk kontak ${lead.contactName}.`,
      },
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (error) {
    console.error('Leads POST error:', error);
    return NextResponse.json({ error: 'Gagal membuat prospek baru.' }, { status: 500 });
  }
}
