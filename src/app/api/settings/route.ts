import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    let settings = await prisma.companySetting.findUnique({
      where: { id: 'default' },
    });

    if (!settings) {
      settings = await prisma.companySetting.create({
        data: { id: 'default' },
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

    const updated = await prisma.companySetting.upsert({
      where: { id: 'default' },
      update: {
        name: body.name,
        legalName: body.legalName,
        email: body.email,
        phone: body.phone,
        website: body.website,
        address: body.address,
        city: body.city,
        postalCode: body.postalCode,
        taxNumber: body.taxNumber,
        bankName: body.bankName,
        bankAccountName: body.bankAccountName,
        bankAccountNumber: body.bankAccountNumber,
        defaultTaxRate: Number(body.defaultTaxRate) || 11,
        currency: body.currency || 'IDR',
        termsQuotation: body.termsQuotation,
        termsInvoice: body.termsInvoice,
      },
      create: {
        id: 'default',
        name: body.name || 'PT Elevore Digital Solusindo',
        legalName: body.legalName,
        email: body.email,
        phone: body.phone,
        website: body.website,
        address: body.address,
        city: body.city,
        postalCode: body.postalCode,
        taxNumber: body.taxNumber,
        bankName: body.bankName,
        bankAccountName: body.bankAccountName,
        bankAccountNumber: body.bankAccountNumber,
        defaultTaxRate: Number(body.defaultTaxRate) || 11,
        currency: body.currency || 'IDR',
        termsQuotation: body.termsQuotation,
        termsInvoice: body.termsInvoice,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE_COMPANY_SETTINGS',
        entity: 'CompanySetting',
        entityId: 'default',
        details: `Memperbarui data dan pengaturan profil perusahaan.`,
      },
    });

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui pengaturan.' }, { status: 500 });
  }
}
