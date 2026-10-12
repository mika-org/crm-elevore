import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q');
    const status = searchParams.get('status');

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        contacts: true,
        _count: {
          select: {
            deals: true,
            quotations: true,
            invoices: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ customers });
  } catch (error) {
    console.error('Customers GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat daftar pelanggan.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const { name, company, email, phone, address, city, taxNumber, notes, contacts } = body;

    if (!name) {
      return NextResponse.json({ error: 'Nama pelanggan wajib diisi.' }, { status: 400 });
    }

    const count = await prisma.customer.count();
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const code = body.code || `CUST-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    const customer = await prisma.customer.create({
      data: {
        code,
        name,
        company: company || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        city: city || null,
        taxNumber: taxNumber || null,
        notes: notes || null,
        contacts: contacts && Array.isArray(contacts) && contacts.length > 0
          ? {
              create: contacts.map((c: any) => ({
                name: c.name,
                position: c.position || null,
                email: c.email || null,
                phone: c.phone || null,
                isPrimary: Boolean(c.isPrimary),
              })),
            }
          : undefined,
      },
      include: { contacts: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_CUSTOMER',
        entity: 'Customer',
        entityId: customer.id,
        details: `Menambahkan pelanggan baru: [${customer.code}] ${customer.name}.`,
      },
    });

    return NextResponse.json({ success: true, customer }, { status: 201 });
  } catch (error) {
    console.error('Customer POST error:', error);
    return NextResponse.json({ error: 'Gagal menambahkan pelanggan baru.' }, { status: 500 });
  }
}
