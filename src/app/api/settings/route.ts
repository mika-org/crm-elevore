import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    let settings = await prisma.companySetting.findFirst();

    if (!settings) {
      settings = await prisma.companySetting.create({
        data: {},
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat pengaturan perusahaan.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const body = await request.json();

    const existing = await prisma.companySetting.findFirst();
    const parsedTaxRate =
      body.defaultTaxRate !== undefined && body.defaultTaxRate !== null && body.defaultTaxRate !== ''
        ? Math.min(100, Math.max(0, Number(body.defaultTaxRate)))
        : 11;

    const settingData = {
      name: body.name || 'PT Elevore Digital Solusindo',
      legalName: body.legalName,
      email: body.email,
      phone: body.phone,
      website: body.website,
      address: body.address,
      city: body.city,
      postalCode: body.postalCode,
      taxNumber: body.taxNumber,
      logoUrl: body.logoUrl !== undefined ? body.logoUrl : (existing?.logoUrl ?? null),
      bankName: body.bankName,
      bankAccountName: body.bankAccountName,
      bankAccountNumber: body.bankAccountNumber,
      defaultTaxRate: Number.isFinite(parsedTaxRate) ? parsedTaxRate : 11,
      currency: body.currency || 'IDR',
      termsQuotation: body.termsQuotation,
      termsInvoice: body.termsInvoice,
    };

    const updated = existing
      ? await prisma.companySetting.update({
          where: { id: existing.id },
          data: settingData,
        })
      : await prisma.companySetting.create({
          data: settingData,
        });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_COMPANY_SETTINGS',
        entity: 'CompanySetting',
        entityId: updated.id,
        details: `Memperbarui data dan pengaturan profil perusahaan.`,
      },
    });

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui pengaturan.' }, { status: 500 });
  }
}
