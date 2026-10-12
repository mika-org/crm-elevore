'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Users,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  FileText,
  Receipt,
  Plus,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/reports')
      .then((res) => res.json())
      .then((resData) => {
        setData(resData);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching dashboard reports:', err);
        setLoading(false);
      });
  }, []);

  const metrics = data?.metrics || {
    totalInvoiceAmount: 0,
    totalPaidAmount: 0,
    totalOutstanding: 0,
    totalOverdue: 0,
    totalCustomers: 0,
    totalLeads: 0,
    leadConversionRate: 0,
  };

  return (
    <AppShell
      title="Dasbor Eksekutif"
      subtitle="Ringkasan performa finansial, prospek, dan alur penjualan Elevore CRM"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/penawaran"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Penawaran</span>
          </Link>
          <Link
            href="/faktur"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Faktur</span>
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">Memuat data dasbor...</div>
      ) : (
        <div className="space-y-8">
          {/* Baris 1: Kartu Metrik Utama Finansial & Bisnis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Omset */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Total Nilai Faktur
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                  {formatRupiah(metrics.totalInvoiceAmount)}
                </h3>
                <p className="text-xs text-slate-500 mt-1">Nilai keseluruhan kontrak & faktur</p>
              </div>
            </div>

            {/* Pembayaran Diterima */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                  Pembayaran Masuk
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-emerald-600 tracking-tight">
                  {formatRupiah(metrics.totalPaidAmount)}
                </h3>
                <p className="text-xs text-slate-500 mt-1">Dana telah diterima di rekening</p>
              </div>
            </div>

            {/* Piutang Belum Dibayar (Outstanding) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                  Piutang Belum Dibayar
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-amber-600 tracking-tight">
                  {formatRupiah(metrics.totalOutstanding)}
                </h3>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>Tagihan aktif belum lunas</span>
                  <Link href="/faktur?filter=outstanding" className="text-indigo-600 font-medium hover:underline">
                    Rincian &rarr;
                  </Link>
                </div>
              </div>
            </div>

            {/* Jatuh Tempo Terlewat (Overdue) */}
            <div className="bg-white p-5 rounded-2xl border border-rose-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-600 uppercase tracking-wider">
                  Jatuh Tempo Terlewat
                </span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-rose-600 tracking-tight">
                  {formatRupiah(metrics.totalOverdue)}
                </h3>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>Memerlukan tindak lanjut</span>
                  <Link href="/faktur?filter=overdue" className="text-rose-600 font-semibold hover:underline">
                    Lihat &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Baris 2: Alur Penjualan (Sales Pipeline Progress) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">Alur Penjualan & Pipeline Prospek</h2>
                <p className="text-xs text-slate-500 mt-0.5">Distribusi peluang deal berdasarkan tahapan penjualan</p>
              </div>
              <Link
                href="/alur-penjualan"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>Buka Papan Kanban</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {data?.pipelineStages?.map((stageItem: any) => (
                <div
                  key={stageItem.stage}
                  className="bg-slate-50 border border-slate-200/70 rounded-xl p-3.5 flex flex-col justify-between"
                >
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    {stageItem.stage}
                  </span>
                  <div className="mt-2">
                    <p className="text-lg font-bold text-slate-900">{stageItem.count} <span className="text-xs font-normal text-slate-500">deal</span></p>
                    <p className="text-xs font-semibold text-indigo-600 truncate mt-0.5">
                      {formatRupiah(stageItem.totalValue)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Baris 3: Tabel Dua Kolom (Faktur Jatuh Tempo & Penawaran Tertunda) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Kolom Kiri: Piutang & Faktur Jatuh Tempo */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-rose-500" />
                    <h2 className="text-sm font-bold text-slate-900">Tagihan Perlu Ditagih Segera</h2>
                  </div>
                  <Link href="/faktur" className="text-xs text-indigo-600 font-semibold hover:underline">
                    Semua Faktur
                  </Link>
                </div>

                <div className="divide-y divide-slate-100">
                  {data?.urgentInvoices?.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">Tidak ada tagihan jatuh tempo saat ini.</p>
                  ) : (
                    data?.urgentInvoices?.map((inv: any) => (
                      <div key={inv.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{inv.invoiceNumber}</p>
                          <p className="text-xs text-slate-500">{inv.customer?.name}</p>
                          <p className="text-[11px] text-rose-600 font-medium mt-0.5">
                            Jatuh tempo: {formatTanggal(inv.dueDate)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-900">{formatRupiah(inv.balanceAmount)}</p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700">
                            Sisa Piutang
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Surat Penawaran Aktif */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    <h2 className="text-sm font-bold text-slate-900">Surat Penawaran Menunggu Konfirmasi</h2>
                  </div>
                  <Link href="/penawaran" className="text-xs text-indigo-600 font-semibold hover:underline">
                    Semua Penawaran
                  </Link>
                </div>

                <div className="divide-y divide-slate-100">
                  {data?.pendingQuotations?.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">Tidak ada penawaran tertunda.</p>
                  ) : (
                    data?.pendingQuotations?.map((qto: any) => (
                      <div key={qto.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{qto.quotationNumber}</p>
                          <p className="text-xs text-slate-500">{qto.customer?.name}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Berlaku hingga: {formatTanggal(qto.validUntil)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-900">{formatRupiah(qto.totalAmount)}</p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                            {qto.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Baris 4: Riwayat Aktivitas Sistem Terkini (Audit Log) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900">Riwayat Aktivitas Sistem Terkini</h2>
              <Link href="/aktivitas" className="text-xs text-indigo-600 font-semibold hover:underline">
                Lihat Semua Log Aktivitas
              </Link>
            </div>

            <div className="space-y-3">
              {data?.recentAuditLogs?.map((log: any) => (
                <div key={log.id} className="flex items-start justify-between text-xs py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-bold text-slate-700">
                      {log.action}
                    </span>
                    <div>
                      <p className="text-slate-800 font-medium">{log.details}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Oleh: <span className="font-semibold text-slate-600">{log.user?.name || 'Sistem'}</span> ({log.user?.role || '-'})
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 font-medium">
                    {formatTanggal(log.createdAt, true)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
