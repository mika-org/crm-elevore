'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  PieChart,
  Users,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Download,
} from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/reports')
      .then((res) => res.json())
      .then((resData) => {
        setData(resData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const metrics = data?.metrics || {};

  return (
    <AppShell
      title="Laporan Finansial & CRM"
      subtitle="Analisis agregat arus kas, performa tim penjualan, dan kesehatan piutang bisnis"
    >
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Memuat laporan...</div>
      ) : (
        <div className="space-y-6">
          {/* Baris 1: Rangkuman Finansial */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Omset Penjualan
              </span>
              <h3 className="text-2xl font-bold text-slate-900 mt-2">
                {formatRupiah(metrics.totalInvoiceAmount)}
              </h3>
              <p className="text-xs text-slate-500 mt-1">Akumulasi seluruh faktur diterbitkan</p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                Realisasi Pembayaran (Cash In)
              </span>
              <h3 className="text-2xl font-bold text-emerald-600 mt-2">
                {formatRupiah(metrics.totalPaidAmount)}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {metrics.totalInvoiceAmount > 0
                  ? `${Math.round((metrics.totalPaidAmount / metrics.totalInvoiceAmount) * 100)}% dari total tagihan terbayar`
                  : '0% terbayar'}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-rose-600 uppercase tracking-wider">
                Total Piutang Berjalan
              </span>
              <h3 className="text-2xl font-bold text-rose-600 mt-2">
                {formatRupiah(metrics.totalOutstanding)}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Termasuk {formatRupiah(metrics.totalOverdue)} lewat jatuh tempo
              </p>
            </div>
          </div>

          {/* Baris 2: Pipeline Penjualan Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-4">
              Distribusi Nilai Pipeline per Tahapan Penjualan
            </h2>
            <div className="space-y-3">
              {data?.pipelineStages?.map((s: any) => {
                const totalAll = data.pipelineStages.reduce((sum: number, item: any) => sum + item.totalValue, 0);
                const pct = totalAll > 0 ? Math.round((s.totalValue / totalAll) * 100) : 0;
                return (
                  <div key={s.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {s.stage} ({s.count} deal)
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatRupiah(s.totalValue)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Baris 3: Metrik Konversi Prospek */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-2">Tingkat Konversi Prospek</h2>
              <div className="flex items-baseline gap-3 mt-3">
                <span className="text-4xl font-extrabold text-indigo-600">
                  {metrics.leadConversionRate}%
                </span>
                <span className="text-xs text-slate-500">
                  Dari total {metrics.totalLeads} prospek tercatat
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Persentase prospek masuk yang berhasil dikonversi menjadi pelanggan korporat dan deal bisnis.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-2">Basis Pelanggan Aktif</h2>
              <div className="flex items-baseline gap-3 mt-3">
                <span className="text-4xl font-extrabold text-emerald-600">
                  {metrics.totalCustomers}
                </span>
                <span className="text-xs text-slate-500">Pelanggan terdaftar</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Seluruh pelanggan memiliki histori penawaran harga dan faktur terarsip rapi.
              </p>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
