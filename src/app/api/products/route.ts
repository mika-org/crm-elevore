import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ProductType } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q');
    const type = searchParams.get('type');

    const where: any = {};
    if (type && type !== 'ALL') where.type = type;
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error('Products GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat produk dan jasa.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();
    const { name, description, type, price, unit } = body;

    if (!name) {
      return NextResponse.json({ error: 'Nama produk/jasa wajib diisi.' }, { status: 400 });
    }

    const count = await prisma.product.count();
    const prefix = type === ProductType.JASA ? 'SRV' : 'PRD';
    const code = body.code || `${prefix}-${String(count + 1).padStart(4, '0')}`;

    const product = await prisma.product.create({
      data: {
        code,
        name,
        description: description || null,
        type: type || ProductType.PRODUK,
        price: Number(price) || 0,
        unit: unit || 'unit',
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE_PRODUCT',
        entity: 'Product',
        entityId: product.id,
        details: `Menambahkan item baru [${product.code}] ${product.name} (Rp ${product.price.toLocaleString('id-ID')}).`,
      },
    });

    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (error) {
    console.error('Product POST error:', error);
    return NextResponse.json({ error: 'Gagal membuat produk/jasa baru.' }, { status: 500 });
  }
}
