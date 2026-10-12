import { NextRequest, NextResponse } from 'next/server';
import { storageService } from '@/lib/storage/storage.factory';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Akses tidak diizinkan.' }, { status: 401 });
    }

    const { path: pathSegments } = await context.params;
    const relativePath = pathSegments.join('/');

    const fileBuffer = await storageService.get(relativePath);
    if (!fileBuffer) {
      return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 404 });
    }

    // Tentukan mime type sederhana berdasarkan ekstensi
    let contentType = 'application/octet-stream';
    const lower = relativePath.toLowerCase();
    if (lower.endsWith('.pdf')) contentType = 'application/pdf';
    else if (lower.endsWith('.png')) contentType = 'image/png';
    else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) contentType = 'image/jpeg';
    else if (lower.endsWith('.webp')) contentType = 'image/webp';
    else if (lower.endsWith('.svg')) contentType = 'image/svg+xml';

    const uint8Array = new Uint8Array(fileBuffer);

    return new NextResponse(uint8Array, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${pathSegments[pathSegments.length - 1]}"`,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    console.error('File serve error:', error);
    return NextResponse.json({ error: 'Gagal membaca file.' }, { status: 500 });
  }
}
