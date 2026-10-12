import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { CustomerStatus, LeadStatus, PipelineStage } from '@prisma/client';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const { id } = await context.params;
    const lead = await prisma.lead.findUnique({ where: { id } });

    if (!lead) {
      return NextResponse.json({ error: 'Prospek tidak ditemukan.' }, { status: 404 });
    }

    if (lead.status === LeadStatus.DIKONVERSI && lead.convertedCustomerId) {
      return NextResponse.json({ error: 'Prospek ini sudah pernah dikonversi.' }, { status: 400 });
    }

    // Generate kode pelanggan unik (misal: CUST-YYYYMM-XXXX)
    const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await prisma.customer.count();
    const customerCode = `CUST-${yearMonth}-${String(count + 1).padStart(4, '0')}`;

    // Buat Pelanggan baru dan Kontak primer
    const customer = await prisma.customer.create({
      data: {
        code: customerCode,
        name: lead.company || lead.contactName,
        company: lead.company || null,
        email: lead.email || null,
        phone: lead.phone || null,
        status: CustomerStatus.AKTIF,
        notes: `Dikonversi dari prospek: "${lead.title}". Catatan awal: ${lead.notes || '-'}`,
        contacts: {
          create: {
            name: lead.contactName,
            email: lead.email || null,
            phone: lead.phone || null,
            position: 'Kontak Utama (Lead)',
            isPrimary: true,
          },
        },
      },
    });

    // Buat deal awal di pipeline penjualan
    const deal = await prisma.deal.create({
      data: {
        title: lead.title,
        customerId: customer.id,
        value: lead.estimatedValue || 0,
        stage: PipelineStage.PENDEKATAN,
        probability: 40,
        assignedToId: lead.assignedToId || user.id,
        notes: `Peluang baru hasil konversi prospek "${lead.title}".`,
      },
    });

    // Update status prospek menjadi DIKONVERSI
    await prisma.lead.update({
      where: { id },
      data: {
        status: LeadStatus.DIKONVERSI,
        convertedCustomerId: customer.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CONVERT_LEAD',
        entity: 'Lead',
        entityId: id,
        details: `Mengonversi prospek "${lead.title}" menjadi Pelanggan [${customer.code}] ${customer.name} dan Deal [${deal.id}].`,
      },
    });

    return NextResponse.json({
      success: true,
      customer,
      deal,
    });
  } catch (error) {
    console.error('Convert lead error:', error);
    return NextResponse.json({ error: 'Gagal mengonversi prospek ke pelanggan.' }, { status: 500 });
  }
}
