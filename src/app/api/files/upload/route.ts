import { NextResponse } from 'next/server';
import { storageService } from '@/lib/storage/storage.factory';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { FileCategory } from '@prisma/client';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Akses ditolak. Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const categoryStr = (formData.get('category') as string) || 'DOKUMEN_PENDUKUNG';
    const customerId = (formData.get('customerId') as string) || undefined;

    if (!file) {
      return NextResponse.json({ error: 'Tidak ada file yang diunggah.' }, { status: 400 });
    }

    // Validasi ukuran file (maksimal 10MB)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'Ukuran file melebihi batas maksimum 10MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const folder = categoryStr.toLowerCase().replace(/_/g, '-');
    const uploaded = await storageService.upload(buffer, file.name, file.type, folder);

    // Simpan metadata ke PostgreSQL via Prisma
    const storedFile = await prisma.storedFile.create({
      data: {
        originalName: uploaded.originalName,
        internalName: uploaded.internalName,
        mimeType: uploaded.mimeType,
        size: uploaded.size,
        relativePath: uploaded.relativePath,
        driver: process.env.FILE_STORAGE_DRIVER || 'local',
        category: (categoryStr as FileCategory) || FileCategory.DOKUMEN_PENDUKUNG,
        customerId: customerId || null,
        uploadedById: user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPLOAD_FILE',
        entity: 'StoredFile',
        entityId: storedFile.id,
        details: `File "${storedFile.originalName}" (${storedFile.category}) diunggah oleh ${user.name}.`,
      },
    });

    return NextResponse.json({
      success: true,
      file: {
        ...storedFile,
        url: storageService.getUrl(storedFile.relativePath),
      },
    });
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ error: 'Gagal mengunggah file.' }, { status: 500 });
  }
}
