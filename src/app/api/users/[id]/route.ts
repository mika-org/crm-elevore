import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { Role } from '@prisma/client';

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });
    if (currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Hanya Super Admin yang dapat mengubah akun.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });

    if (id === currentUser.id && body.isActive === false) {
      return NextResponse.json(
        { error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (body.username !== undefined) {
      const nextUsername = body.username.toLowerCase().trim();
      if (!/^[a-z0-9._-]+$/.test(nextUsername)) {
        return NextResponse.json(
          { error: 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung.' },
          { status: 400 }
        );
      }
      if (nextUsername !== existing.username) {
        const dup = await prisma.user.findUnique({ where: { username: nextUsername } });
        if (dup) return NextResponse.json({ error: `Username "${nextUsername}" sudah digunakan.` }, { status: 409 });
      }
      updateData.username = nextUsername;
    }

    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.phone !== undefined) updateData.phone = body.phone ? body.phone.trim() : null;
    if (body.role !== undefined) updateData.role = body.role as Role;
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);

    if (body.email !== undefined) {
      const nextEmail = body.email ? body.email.toLowerCase().trim() : null;
      if (nextEmail && nextEmail !== existing.email) {
        const dupEmail = await prisma.user.findUnique({ where: { email: nextEmail } });
        if (dupEmail) return NextResponse.json({ error: `Email "${nextEmail}" sudah digunakan.` }, { status: 409 });
      }
      updateData.email = nextEmail;
    }

    if (body.password && body.password.trim().length > 0) {
      if (body.password.length < 6) {
        return NextResponse.json({ error: 'Kata sandi baru minimal 6 karakter.' }, { status: 400 });
      }
      updateData.password = await hashPassword(body.password);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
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
        action: 'UPDATE_USER',
        entity: 'User',
        entityId: id,
        details: `Memperbarui akun @${updated.username} (${updated.name}, ${updated.role}, aktif: ${updated.isActive}).`,
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    console.error('Users PUT error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui akun.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });
    if (currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Hanya Super Admin yang dapat menghapus akun.' }, { status: 403 });
    }

    const { id } = await context.params;
    if (id === currentUser.id) {
      return NextResponse.json(
        { error: 'Anda tidak dapat menghapus akun yang sedang Anda gunakan.' },
        { status: 400 }
      );
    }

    const deleted = await prisma.user.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'DELETE_USER',
        entity: 'User',
        entityId: id,
        details: `Menghapus akun @${deleted.username} (${deleted.name}).`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Users DELETE error:', error);
    return NextResponse.json(
      { error: 'Akun tidak dapat dihapus karena masih memiliki data terkait (faktur/penawaran). Nonaktifkan akun saja.' },
      { status: 400 }
    );
  }
}
