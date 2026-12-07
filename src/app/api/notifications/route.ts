import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { CashflowStatus, CashflowType, InvoiceStatus, RecurringInterval } from '@prisma/client';

export interface NotificationItem {
  id: string;
  type: 'OVERDUE_INVOICE' | 'UPCOMING_INVOICE' | 'RECURRING_INVOICE' | 'UNPAID_EXPENSE' | 'RECURRING_CASHFLOW';
  severity: 'danger' | 'warning' | 'info';
  title: string;
  message: string;
  href: string;
  date: string;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401 });

    const now = new Date();
    const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [overdueInvoices, upcomingInvoices, dueRecurringInvoices, unpaidExpenses, dueRecurringCashflows] =
      await Promise.all([
        prisma.invoice.findMany({
          where: {
            balanceAmount: { gt: 0 },
            dueDate: { lt: now },
            status: { notIn: [InvoiceStatus.LUNAS, InvoiceStatus.DIBATALKAN] },
          },
          include: { customer: { select: { name: true } } },
          orderBy: { dueDate: 'asc' },
          take: 10,
        }),
        prisma.invoice.findMany({
          where: {
            balanceAmount: { gt: 0 },
            dueDate: { gte: now, lte: inSevenDays },
            status: { notIn: [InvoiceStatus.LUNAS, InvoiceStatus.DIBATALKAN] },
          },
          include: { customer: { select: { name: true } } },
          orderBy: { dueDate: 'asc' },
          take: 10,
        }),
        prisma.invoice.findMany({
          where: {
            isRecurring: true,
            recurringInterval: { not: RecurringInterval.NONE },
            nextBillingDate: { lte: now },
            status: { not: InvoiceStatus.DIBATALKAN },
          },
          include: { customer: { select: { name: true } } },
          take: 5,
        }),
        prisma.cashflow.findMany({
          where: {
            type: CashflowType.PENGELUARAN,
            status: CashflowStatus.BELUM_BAYAR,
          },
          orderBy: { transactionDate: 'asc' },
          take: 10,
        }),
        prisma.cashflow.findMany({
          where: {
            isRecurring: true,
            recurringInterval: { not: RecurringInterval.NONE },
            nextBillingDate: { lte: now },
          },
          take: 5,
        }),
      ]);

    const notifications: NotificationItem[] = [];

    for (const inv of overdueInvoices) {
      notifications.push({
        id: `overdue-${inv.id}`,
        type: 'OVERDUE_INVOICE',
        severity: 'danger',
        title: `Faktur Lewat Jatuh Tempo (${inv.invoiceNumber})`,
        message: `${inv.customer?.name || 'Pelanggan'} — Sisa piutang Rp${Math.round(inv.balanceAmount).toLocaleString('id-ID')}`,
        href: '/faktur?filter=overdue',
        date: inv.dueDate.toISOString(),
      });
    }

    for (const inv of upcomingInvoices) {
      notifications.push({
        id: `upcoming-${inv.id}`,
        type: 'UPCOMING_INVOICE',
        severity: 'warning',
        title: `Faktur Mendekati Jatuh Tempo (${inv.invoiceNumber})`,
        message: `${inv.customer?.name || 'Pelanggan'} — Sisa Rp${Math.round(inv.balanceAmount).toLocaleString('id-ID')}`,
        href: '/faktur?filter=outstanding',
        date: inv.dueDate.toISOString(),
      });
    }

    for (const inv of dueRecurringInvoices) {
      notifications.push({
        id: `rec-inv-${inv.id}`,
        type: 'RECURRING_INVOICE',
        severity: 'info',
        title: `Tagihan Berulang Siap Terbit (${inv.invoiceNumber})`,
        message: `${inv.customer?.name || 'Pelanggan'} — Jadwal tagihan siklus baru sudah masuk`,
        href: '/faktur',
        date: (inv.nextBillingDate || now).toISOString(),
      });
    }

    for (const exp of unpaidExpenses) {
      notifications.push({
        id: `unpaid-exp-${exp.id}`,
        type: 'UNPAID_EXPENSE',
        severity: 'warning',
        title: `Pengeluaran Belum Dibayar`,
        message: `${exp.title} — Rp${Math.round(exp.amount).toLocaleString('id-ID')}`,
        href: '/keuangan',
        date: exp.transactionDate.toISOString(),
      });
    }

    for (const cf of dueRecurringCashflows) {
      notifications.push({
        id: `rec-cf-${cf.id}`,
        type: 'RECURRING_CASHFLOW',
        severity: 'info',
        title:
          cf.type === CashflowType.PEMASUKAN
            ? `Pemasukan Berulang Jatuh Tempo`
            : `Pengeluaran Berulang Jatuh Tempo`,
        message: `${cf.title} — Rp${Math.round(cf.amount).toLocaleString('id-ID')}`,
        href: '/keuangan',
        date: (cf.nextBillingDate || now).toISOString(),
      });
    }

    return NextResponse.json({
      notifications,
      unreadCount: notifications.length,
    });
  } catch (error) {
    console.error('Notifications GET error:', error);
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }
}
