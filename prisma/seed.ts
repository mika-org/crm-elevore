import { PrismaClient, Role, LeadStatus, LeadSource, CustomerStatus, PipelineStage, ActivityType, ProductType, QuotationStatus, InvoiceStatus, PaymentMethod } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Menjalankan Seeding Database Elevore CRM...');

  const passwordHash = await bcrypt.hash('admin123', 10);
  const salesPasswordHash = await bcrypt.hash('sales123', 10);
  const financePasswordHash = await bcrypt.hash('finance123', 10);

  // 1. Pengaturan Perusahaan Default
  let company = await prisma.companySetting.findFirst();
  if (!company) {
    company = await prisma.companySetting.create({
      data: {
        name: 'PT Elevore Digital Solusindo',
        legalName: 'PT Elevore Digital Solusindo',
        email: 'kontak@elevore.id',
        phone: '+62 21 5567 8901',
        website: 'https://elevore.id',
        address: 'Gedung Elevore Tower Lt. 12, Jl. Jend. Sudirman No. 45',
        city: 'Jakarta Selatan',
        postalCode: '12190',
        taxNumber: '01.345.678.9-012.000',
        bankName: 'Bank Central Asia (BCA)',
        bankAccountName: 'PT Elevore Digital Solusindo',
        bankAccountNumber: '882-991-0023',
        defaultTaxRate: 11,
        currency: 'IDR',
        termsQuotation: '1. Surat penawaran ini berlaku selama 14 hari kalender sejak diterbitkan.\n2. Pembayaran tahap 1 (DP 50%) dilakukan setelah PO/SPK disepakati.\n3. Nilai penawaran sudah mencakup PPN 11% sesuai peraturan perundangan.\n4. Garansi pemeliharaan sistem selama 30 hari pasca serah terima.',
        termsInvoice: '1. Pembayaran ditransfer ke rekening resmi BCA a/n PT Elevore Digital Solusindo.\n2. Mohon mencantumkan nomor faktur pada keterangan transfer.\n3. Konfirmasi pembayaran dapat dikirim melalui sistem atau email ke finance@elevore.id.',
      },
    });
  }

  // 2. Users
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      password: passwordHash,
    },
    create: {
      username: 'admin',
      name: 'Administrator Elevore',
      email: 'admin@elevore.id',
      password: passwordHash,
      role: Role.ADMIN,
      phone: '081298765432',
    },
  });

  const salesUser = await prisma.user.upsert({
    where: { username: 'sales' },
    update: {
      password: salesPasswordHash,
    },
    create: {
      username: 'sales',
      name: 'Budi Santoso',
      email: 'sales@elevore.id',
      password: salesPasswordHash,
      role: Role.SALES,
      phone: '081312345678',
    },
  });

  const financeUser = await prisma.user.upsert({
    where: { username: 'finance' },
    update: {
      password: financePasswordHash,
    },
    create: {
      username: 'finance',
      name: 'Siti Rahmawati',
      email: 'finance@elevore.id',
      password: financePasswordHash,
      role: Role.FINANCE,
      phone: '081387654321',
    },
  });

  // 3. Produk & Jasa
  const products = [
    {
      code: 'PRD-WEB-001',
      name: 'Pengembangan Aplikasi Web Enterprise',
      description: 'Layanan rancang bangun web app skala enterprise berbasis Next.js, PostgreSQL, & Cloud Infrastructure',
      type: ProductType.JASA,
      price: 45000000,
      unit: 'paket',
    },
    {
      code: 'PRD-UIX-002',
      name: 'Desain UI/UX & Prototipe Interaktif',
      description: 'Riset pengguna, pembuatan design system, wireframing, dan desain high-fidelity interaktif di Figma',
      type: ProductType.JASA,
      price: 18000000,
      unit: 'paket',
    },
    {
      code: 'PRD-CRM-003',
      name: 'Lisensi Elevore CRM Cloud (Tahunan)',
      description: 'Lisensi cloud platform CRM, Quotation & Invoice multi-pengguna dengan penyimpanan terintegrasi',
      type: ProductType.PRODUK,
      price: 12000000,
      unit: 'tahun',
    },
    {
      code: 'PRD-MNT-004',
      name: 'Paket Pemeliharaan & SLA 99.9%',
      description: 'Dukungan teknis prioritas 24/7, pembaruan keamanan bulanan, dan backup otomatis',
      type: ProductType.JASA,
      price: 5000000,
      unit: 'bulan',
    },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { code: prod.code },
      update: {},
      create: prod,
    });
  }

  const p1 = await prisma.product.findUnique({ where: { code: 'PRD-WEB-001' } });
  const p2 = await prisma.product.findUnique({ where: { code: 'PRD-UIX-002' } });

  // 4. Pelanggan (Customers) & Kontak
  const customer1 = await prisma.customer.upsert({
    where: { code: 'CUST-2026-001' },
    update: {},
    create: {
      code: 'CUST-2026-001',
      name: 'PT Nusantara Maju Teknologi',
      company: 'Nusantara Group',
      email: 'purchasing@nusantaramaju.co.id',
      phone: '021-58901234',
      address: 'Kawasan Industri MM2100, Blok C-3',
      city: 'Bekasi',
      taxNumber: '02.456.789.1-412.000',
      status: CustomerStatus.AKTIF,
      notes: 'Klien korporat di bidang manufaktur & otomasi.',
      contacts: {
        create: [
          {
            name: 'Hendro Gunawan',
            position: 'Head of IT & Digital Transformation',
            email: 'hendro.g@nusantaramaju.co.id',
            phone: '081198761234',
            isPrimary: true,
          },
          {
            name: 'Dewi Lestari',
            position: 'Procurement Specialist',
            email: 'dewi.l@nusantaramaju.co.id',
            phone: '081287654321',
            isPrimary: false,
          },
        ],
      },
    },
  });

  const customer2 = await prisma.customer.upsert({
    where: { code: 'CUST-2026-002' },
    update: {},
    create: {
      code: 'CUST-2026-002',
      name: 'CV Borneo Sukses Mandiri',
      company: 'Borneo Logistics',
      email: 'info@borneosukses.id',
      phone: '0541-765432',
      address: 'Jl. Mulawarman No. 88',
      city: 'Balikpapan',
      taxNumber: '03.789.123.4-721.000',
      status: CustomerStatus.AKTIF,
      notes: 'Penyedia logistik dan pergudangan regional Kalimantan.',
      contacts: {
        create: [
          {
            name: 'Bambang Trihatmojo',
            position: 'Direktur Operasional',
            email: 'bambang@borneosukses.id',
            phone: '081399887766',
            isPrimary: true,
          },
        ],
      },
    },
  });

  // 5. Prospek (Leads)
  await prisma.lead.createMany({
    data: [
      {
        title: 'Modernisasi Portal Layanan Pelanggan',
        company: 'PT Sentosa Bahari Abadi',
        contactName: 'Agus Pratama',
        email: 'agus.p@sentosabahari.com',
        phone: '081245678901',
        status: LeadStatus.KUALIFIKASI,
        source: LeadSource.WEBSITE,
        estimatedValue: 65000000,
        notes: 'Tertarik integrasi sistem pelacakan kontainer dan faktur online.',
        assignedToId: salesUser.id,
      },
      {
        title: 'Pengadaan CRM Multi-Cabang',
        company: 'Klinik Medika Pratama',
        contactName: 'dr. Indah Permatasari',
        email: 'indah@medikapratama.id',
        phone: '081367891234',
        status: LeadStatus.BARU,
        source: LeadSource.REFERRAL,
        estimatedValue: 35000000,
        notes: 'Membutuhkan sistem pencatatan prospek pasien corporate.',
        assignedToId: salesUser.id,
      },
    ],
    skipDuplicates: true,
  });

  // 6. Alur Penjualan (Pipeline Deals)
  const deal1 = await prisma.deal.create({
    data: {
      title: 'Pengembangan ERP & CRM Modul Distribusi',
      customerId: customer1.id,
      value: 63000000,
      stage: PipelineStage.PROPOSAL,
      probability: 75,
      closeDate: new Date('2026-11-30'),
      notes: 'Proposal penawaran teknis dan komersial telah dikirim.',
      assignedToId: salesUser.id,
    },
  });

  // 7. Surat Penawaran (Quotation)
  const subtotalQto = 45000000 + 18000000;
  const taxQto = subtotalQto * 0.11;
  const totalQto = subtotalQto + taxQto;

  const quotation1 = await prisma.quotation.create({
    data: {
      quotationNumber: 'SP-202610-001',
      customerId: customer1.id,
      dealId: deal1.id,
      date: new Date(),
      validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: QuotationStatus.DISETUJUI,
      revisionNumber: 1,
      subtotal: subtotalQto,
      discountAmount: 0,
      taxRate: 11,
      taxAmount: taxQto,
      totalAmount: totalQto,
      notes: 'Penawaran paket lengkap web app enterprise dan perancangan UI/UX sistem.',
      terms: company.termsQuotation,
      createdById: salesUser.id,
      items: {
        create: [
          {
            name: p1?.name || 'Pengembangan Aplikasi Web Enterprise',
            description: p1?.description || '',
            productId: p1?.id,
            quantity: 1,
            unitPrice: 45000000,
            discount: 0,
            total: 45000000,
          },
          {
            name: p2?.name || 'Desain UI/UX & Prototipe Interaktif',
            description: p2?.description || '',
            productId: p2?.id,
            quantity: 1,
            unitPrice: 18000000,
            discount: 0,
            total: 18000000,
          },
        ],
      },
    },
  });

  // 8. Faktur / Invoice
  const invoice1 = await prisma.invoice.create({
    data: {
      invoiceNumber: 'INV-202610-001',
      quotationId: quotation1.id,
      customerId: customer1.id,
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: InvoiceStatus.SEBAGIAN,
      subtotal: subtotalQto,
      discountAmount: 0,
      taxRate: 11,
      taxAmount: taxQto,
      totalAmount: totalQto,
      paidAmount: totalQto / 2, // DP 50%
      balanceAmount: totalQto / 2,
      notes: 'Tagihan Termin 1 (Uang Muka 50%) atas SPK Pengembangan Sistem Web Enterprise.',
      terms: company.termsInvoice,
      createdById: financeUser.id,
      items: {
        create: [
          {
            name: p1?.name || 'Pengembangan Aplikasi Web Enterprise',
            description: 'Uang Muka 50% Proyek Web Enterprise',
            productId: p1?.id,
            quantity: 1,
            unitPrice: 45000000,
            discount: 0,
            total: 45000000,
          },
          {
            name: p2?.name || 'Desain UI/UX & Prototipe Interaktif',
            description: 'Uang Muka 50% UI/UX Desain',
            productId: p2?.id,
            quantity: 1,
            unitPrice: 18000000,
            discount: 0,
            total: 18000000,
          },
        ],
      },
    },
  });

  // 9. Pembayaran (Payment)
  await prisma.payment.create({
    data: {
      paymentNumber: 'PAY-202610-001',
      invoiceId: invoice1.id,
      amount: totalQto / 2,
      paymentDate: new Date(),
      paymentMethod: PaymentMethod.TRANSFER_BANK,
      referenceNumber: 'BCA-TRF-98214812',
      notes: 'Pembayaran DP 50% melalui transfer BCA.',
      createdById: financeUser.id,
    },
  });

  // 10. Audit Log Awal
  await prisma.auditLog.create({
    data: {
      userId: adminUser.id,
      action: 'SYSTEM_SEED',
      entity: 'System',
      details: 'Inisialisasi sistem database awal Elevore CRM berhasil dijalankan.',
    },
  });

  console.log('Seeding selesai dengan sukses!');
  console.log('Akun Default (username / password):');
  console.log('- Super Admin : admin / admin123');
  console.log('- Sales       : sales / sales123');
  console.log('- Finance     : finance / finance123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
