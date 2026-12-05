import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { Role } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });
    if (user.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Hanya Super Admin yang dapat mengakses manajemen akun.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const search = searchParams.get('q');

    const where: any = {};
    if (role && role !== 'ALL') where.role = role;
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ users, currentUserId: user.id });
  } catch (error) {
    console.error('Users GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat daftar akun.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });
    if (currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Hanya Super Admin yang dapat menambah akun.' }, { status: 403 });
    }

    const body = await request.json();
    const username = (body.username || '').toLowerCase().trim();
    const name = (body.name || '').trim();
    const password = body.password || '';
    const email = body.email ? body.email.toLowerCase().trim() : null;
    const phone = body.phone ? body.phone.trim() : null;
    const role = (body.role as Role) || Role.SALES;

    if (!username || !name || password.length < 6) {
      return NextResponse.json(
        { error: 'Username, nama lengkap, dan kata sandi (minimal 6 karakter) wajib diisi.' },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9._-]+$/.test(username)) {
      return NextResponse.json(
        { error: 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung.' },
        { status: 400 }
      );
    }

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) {
      return NextResponse.json({ error: `Username "${username}" sudah digunakan.` }, { status: 409 });
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return NextResponse.json({ error: `Email "${email}" sudah digunakan.` }, { status: 409 });
      }
    }

    const passwordHash = await hashPassword(password);

    const created = await prisma.user.create({
      data: {
        username,
        name,
        email,
        phone,
        password: passwordHash,
        role,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'CREATE_USER',
        entity: 'User',
        entityId: created.id,
        details: `Membuat akun baru @${created.username} (${created.name}, ${created.role}).`,
      },
    });

    return NextResponse.json({ success: true, user: created }, { status: 201 });
  } catch (error) {
    console.error('Users POST error:', error);
    return NextResponse.json({ error: 'Gagal membuat akun baru.' }, { status: 500 });
  }
}
