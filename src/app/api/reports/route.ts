import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { InvoiceStatus, PipelineStage } from '@prisma/client';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const now = new Date();

    // 1. Metrik Keuangan Utama
    const invoices = await prisma.invoice.findMany({
      where: { status: { not: InvoiceStatus.DIBATALKAN } },
      select: {
        totalAmount: true,
        paidAmount: true,
        balanceAmount: true,
        status: true,
        dueDate: true,
      },
    });

    const totalInvoiceAmount = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalPaidAmount = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOutstanding = invoices.reduce((s, i) => s + i.balanceAmount, 0);

    const overdueInvoices = invoices.filter(
      (i) => i.balanceAmount > 0 && new Date(i.dueDate) < now && i.status !== InvoiceStatus.LUNAS
    );
    const totalOverdue = overdueInvoices.reduce((s, i) => s + i.balanceAmount, 0);

    // 2. Metrik CRM & Alur Penjualan
    const totalCustomers = await prisma.customer.count();
    const totalLeads = await prisma.lead.count();
    const convertedLeads = await prisma.lead.count({ where: { status: 'DIKONVERSI' } });
    const leadConversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;

    // Nilai Deals per Pipeline Stage
    const deals = await prisma.deal.findMany({
      select: { stage: true, value: true },
    });

    const pipelineStages = Object.values(PipelineStage).map((stage) => {
      const stageDeals = deals.filter((d) => d.stage === stage);
      return {
        stage,
        count: stageDeals.length,
        totalValue: stageDeals.reduce((s, d) => s + d.value, 0),
      };
    });

    // 3. Aktivitas Terkini / Audit Log
    const recentAuditLogs = await prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, role: true } } },
    });

    // 4. Faktur yang Mendekati atau Melewati Jatuh Tempo
    const urgentInvoices = await prisma.invoice.findMany({
      where: {
        balanceAmount: { gt: 0 },
        status: { notIn: [InvoiceStatus.LUNAS, InvoiceStatus.DIBATALKAN] },
      },
      include: {
        customer: { select: { name: true, code: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 5,
    });

    // 5. Surat Penawaran Menunggu Konfirmasi
    const pendingQuotations = await prisma.quotation.findMany({
      where: { status: { in: ['DRAFT', 'DIKIRIM'] } },
      include: { customer: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    return NextResponse.json({
      metrics: {
        totalInvoiceAmount,
        totalPaidAmount,
        totalOutstanding,
        totalOverdue,
        totalCustomers,
        totalLeads,
        leadConversionRate,
      },
      pipelineStages,
      recentAuditLogs,
      urgentInvoices,
      pendingQuotations,
    });
  } catch (error) {
    console.error('Reports GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat ringkasan laporan.' }, { status: 500 });
  }
}
