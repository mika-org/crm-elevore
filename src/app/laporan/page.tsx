'use client';

import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import AppShell from '@/components/AppShell';
import Pagination from '@/components/Pagination';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  AlertTriangle,
  Download,
  FileText,
  Clock,
  GitBranch,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'all' | 'this_month' | 'last_3_months' | 'this_year'>('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'aging' | 'customers' | 'pipeline'>('overview');

  // Pagination state untuk tabel Piutang & Top Pelanggan
  const [agingPage, setAgingPage] = useState(1);
  const [agingPageSize, setAgingPageSize] = useState(10);
  const [custPage, setCustPage] = useState(1);
  const [custPageSize, setCustPageSize] = useState(10);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?period=${period}`)
      .then((res) => res.json())
      .then((resData) => {
        setData(resData);
        setAgingPage(1);
        setCustPage(1);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [period]);

  const metrics = data?.metrics || {};
  const cashflow = data?.cashflowSummary || {};
  const agingBuckets = data?.arAging?.buckets || { current: 0, d1_30: 0, d31_60: 0, d60plus: 0 };
  const agingInvoices: any[] = data?.arAging?.invoices || [];
  const topCustomers: any[] = data?.topCustomers || [];
  const pipelineStages: any[] = data?.pipelineStages || [];
  const expenseByCategory: any[] = data?.expenseByCategory || [];
  const monthlyStats: any[] = data?.monthlyStats || [];

  const paginatedAging = agingInvoices.slice((agingPage - 1) * agingPageSize, agingPage * agingPageSize);
  const paginatedCustomers = topCustomers.slice((custPage - 1) * custPageSize, custPage * custPageSize);

  const handleExportExcel = () => {
    if (!data) return;

    const periodLabels: Record<string, string> = {
      all: 'Semua Periode',
      this_month: 'Bulan Ini',
      last_3_months: '3 Bulan Terakhir',
      this_year: 'Tahun Ini',
    };

    const wb = XLSX.utils.book_new();

    // =========================================================================
    // SHEET 1: RINGKASAN EKSEKUTIF
    // =========================================================================
    const summaryRows: (string | number)[][] = [
      ['LAPORAN FINANSIAL & CRM — ELEVORE'],
      ['Periode Laporan', periodLabels[period] || period],
      ['Tanggal Ekspor', formatTanggal(new Date(), true)],
      [],
      ['1. RINGKASAN KEUANGAN & LABA RUGI', 'Nominal (IDR)'],
      ['Total Omset Faktur Diterbitkan', Math.round(metrics.totalInvoiceAmount || 0)],
      ['Realisasi Pembayaran Faktur (Cash In)', Math.round(metrics.totalPaidAmount || 0)],
      ['Pemasukan Kas Lainnya (Sudah Bayar)', Math.round(cashflow.totalPemasukanKas || 0)],
      ['Total Pemasukan Gabungan', Math.round(cashflow.totalPemasukanGabungan || 0)],
      ['Total Pengeluaran Kas (Sudah Bayar)', Math.round(cashflow.totalPengeluaranKas || 0)],
      ['Laba / Arus Kas Bersih', Math.round(cashflow.labaBersih || 0)],
      ['Total Piutang Berjalan', Math.round(metrics.totalOutstanding || 0)],
      ['Piutang Lewat Jatuh Tempo', Math.round(metrics.totalOverdue || 0)],
      ['Kewajiban Pengeluaran Belum Bayar', Math.round(cashflow.belumBayarPengeluaran || 0)],
      [],
      ['2. RINGKASAN CRM & PENJUALAN', 'Nilai'],
      ['Total Pelanggan Aktif', metrics.totalCustomers || 0],
      ['Total Prospek Masuk', metrics.totalLeads || 0],
      ['Prospek Dikonversi', metrics.convertedLeads || 0],
      ['Rasio Konversi Prospek (%)', metrics.leadConversionRate || 0],
      ['Total Surat Penawaran', metrics.totalQuotations || 0],
      ['Penawaran Disetujui', metrics.approvedQuotations || 0],
      ['Rasio Persetujuan Penawaran (%)', metrics.quotationWinRate || 0],
      [],
      ['3. RINGKASAN UMUR PIUTANG (AR AGING)', 'Nominal (IDR)'],
      ['Belum Jatuh Tempo', Math.round(agingBuckets.current || 0)],
      ['Lewat 1 - 30 Hari', Math.round(agingBuckets.d1_30 || 0)],
      ['Lewat 31 - 60 Hari', Math.round(agingBuckets.d31_60 || 0)],
      ['Lewat > 60 Hari', Math.round(agingBuckets.d60plus || 0)],
      [],
      ['4. TREN BULANAN TAHUN BERJALAN', 'Omset Faktur (IDR)', 'Pemasukan Lunas (IDR)', 'Pengeluaran Kas (IDR)', 'Arus Kas Bersih (IDR)'],
      ...monthlyStats.map((m: any) => [
        m.month,
        Math.round(m.sales || 0),
        Math.round(m.profit || 0),
        Math.round(m.expense || 0),
        Math.round(m.net || 0),
      ]),
      [],
      ['5. DISTRIBUSI PIPELINE PENJUALAN', 'Jumlah Deal', 'Total Nilai (IDR)'],
      ...pipelineStages.map((s: any) => [s.stage, s.count || 0, Math.round(s.totalValue || 0)]),
      [],
      ['6. PENGELUARAN PER KATEGORI', 'Jumlah Transaksi', 'Total (IDR)', 'Persentase (%)'],
      ...expenseByCategory.map((c: any) => [c.category, c.count || 0, Math.round(c.total || 0), c.percent || 0]),
    ];

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [
      { wch: 38 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

    // =========================================================================
    // SHEET 2: DETAIL TRANSAKSI LENGKAP
    // =========================================================================
    const detailList: any[] = data.detailTransactions || [];
    const detailHeader = [
      'No',
      'Kode / Nomor',
      'Sumber',
      'Jenis',
      'Tanggal',
      'Jatuh Tempo / Tgl Bayar',
      'Pelanggan / Kategori',
      'Judul / Rincian Item',
      'Subtotal (IDR)',
      'Diskon (IDR)',
      'PPN (%)',
      'PPN (IDR)',
      'Total (IDR)',
      'Terbayar (IDR)',
      'Sisa (IDR)',
      'Status',
      'Metode Pembayaran',
      'No. Referensi',
      'Catatan',
    ];

    const detailRows = detailList.map((t, idx) => [
      idx + 1,
      t.code,
      t.source,
      t.type,
      t.transactionDate ? formatTanggal(t.transactionDate) : '-',
      t.dueDate ? formatTanggal(t.dueDate) : '-',
      t.category || '-',
      t.title || '-',
      Math.round(t.subtotal || 0),
      Math.round(t.discountAmount || 0),
      Number(t.taxRate || 0),
      Math.round(t.taxAmount || 0),
      Math.round(t.totalAmount || 0),
      Math.round(t.paidAmount || 0),
      Math.round(t.balanceAmount || 0),
      t.status,
      (t.paymentMethod || '-').replace(/_/g, ' '),
      t.referenceNumber || '-',
      t.notes || '-',
    ]);

    const wsDetail = XLSX.utils.aoa_to_sheet([detailHeader, ...detailRows]);
    wsDetail['!cols'] = [
      { wch: 5 },
      { wch: 20 },
      { wch: 16 },
      { wch: 20 },
      { wch: 16 },
      { wch: 20 },
      { wch: 26 },
      { wch: 38 },
      { wch: 16 },
      { wch: 14 },
      { wch: 10 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 18 },
      { wch: 18 },
      { wch: 30 },
    ];
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Transaksi');

    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `Laporan_Elevore_${period}_${dateTag}.xlsx`);
  };

  return (
    <AppShell
      title="Laporan Finansial & CRM"
      subtitle="Analisis laba rugi, arus kas, umur piutang (AR Aging), performa pelanggan, dan pipeline penjualan"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7033F5] cursor-pointer"
          >
            <option value="all">Semua Periode</option>
            <option value="this_month">Bulan Ini</option>
            <option value="last_3_months">3 Bulan Terakhir</option>
            <option value="this_year">Tahun Ini</option>
          </select>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={loading || !data}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Memuat laporan lengkap...</div>
      ) : (
        <div className="space-y-6">
          {/* Tab Navigasi Laporan */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'overview', label: 'Laba Rugi & Arus Kas', icon: BarChart3 },
              { id: 'aging', label: `Umur Piutang (${agingInvoices.length})`, icon: Clock },
              { id: 'customers', label: `Top Pelanggan (${topCustomers.length})`, icon: Users },
              { id: 'pipeline', label: 'Pipeline & Konversi CRM', icon: GitBranch },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-[#7033F5] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* ============================================================ */}
          {/* TAB 1: RINGKASAN LABA RUGI & ARUS KAS                        */}
          {/* ============================================================ */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Utama */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Omset Faktur</span>
                    <FileText className="w-4 h-4 text-indigo-500" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 mt-2">
                    {formatRupiah(metrics.totalInvoiceAmount)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {metrics.completedOrdersCount || 0} lunas · {metrics.runningOrdersCount || 0} berjalan
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">Total Pemasukan</span>
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xl font-extrabold text-emerald-600 mt-2">
                    {formatRupiah(cashflow.totalPemasukanGabungan)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Faktur: {formatRupiah(metrics.totalPaidAmount)} · Kas: {formatRupiah(cashflow.totalPemasukanKas)}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-rose-600 uppercase tracking-wider">Total Pengeluaran</span>
                    <TrendingDown className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="text-xl font-extrabold text-rose-600 mt-2">
                    {formatRupiah(cashflow.totalPengeluaranKas)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Belum bayar: {formatRupiah(cashflow.belumBayarPengeluaran)}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#7033F5] uppercase tracking-wider">Laba / Arus Kas Bersih</span>
                    <Wallet className="w-4 h-4 text-[#7033F5]" />
                  </div>
                  <p
                    className={`text-xl font-extrabold mt-2 ${
                      (cashflow.labaBersih || 0) >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    {formatRupiah(cashflow.labaBersih)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Piutang aktif: {formatRupiah(metrics.totalOutstanding)}
                  </p>
                </div>
              </div>

              {/* Grafik Tren 12 Bulan */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Tren Bulanan Tahun Berjalan</h2>
                    <p className="text-xs text-slate-500">Perbandingan omset faktur, pemasukan lunas, dan pengeluaran kas</p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] font-semibold">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#7033F5]" /> Omset
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Pemasukan
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Pengeluaran
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2 items-end h-48 pt-4 border-b border-slate-100 pb-2">
                  {monthlyStats.map((m: any) => (
                    <div key={m.month} className="flex flex-col items-center gap-1.5 h-full justify-end group relative">
                      <div className="flex items-end gap-0.5 h-36 w-full justify-center">
                        <div
                          className="w-2.5 bg-[#7033F5] rounded-t transition-all"
                          style={{ height: `${m.salesPercent}%` }}
                          title={`Omset ${m.month}: ${formatRupiah(m.sales)}`}
                        />
                        <div
                          className="w-2.5 bg-emerald-500 rounded-t transition-all"
                          style={{ height: `${m.profitPercent}%` }}
                          title={`Pemasukan ${m.month}: ${formatRupiah(m.profit)}`}
                        />
                        <div
                          className="w-2.5 bg-rose-500 rounded-t transition-all"
                          style={{ height: `${m.expensePercent}%` }}
                          title={`Pengeluaran ${m.month}: ${formatRupiah(m.expense)}`}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500">{m.month}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Breakdown Pengeluaran per Kategori */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                <h2 className="text-sm font-bold text-slate-900 mb-4">Pengeluaran Operasional per Kategori</h2>
                {expenseByCategory.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Belum ada pengeluaran lunas yang tercatat pada periode ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {expenseByCategory.map((cat: any) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            {cat.category} ({cat.count} transaksi)
                          </span>
                          <span className="font-bold text-rose-600">
                            {formatRupiah(cat.total)} ({cat.percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full transition-all"
                            style={{ width: `${cat.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: UMUR PIUTANG (AR AGING)                               */}
          {/* ============================================================ */}
          {activeTab === 'aging' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-semibold text-emerald-600 uppercase">Belum Jatuh Tempo</span>
                  <p className="text-lg font-extrabold text-slate-900 mt-1.5">{formatRupiah(agingBuckets.current)}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-semibold text-amber-600 uppercase">Lewat 1–30 Hari</span>
                  <p className="text-lg font-extrabold text-amber-600 mt-1.5">{formatRupiah(agingBuckets.d1_30)}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-semibold text-orange-600 uppercase">Lewat 31–60 Hari</span>
                  <p className="text-lg font-extrabold text-orange-600 mt-1.5">{formatRupiah(agingBuckets.d31_60)}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-[11px] font-semibold text-rose-600 uppercase">Lewat &gt; 60 Hari</span>
                  <p className="text-lg font-extrabold text-rose-600 mt-1.5">{formatRupiah(agingBuckets.d60plus)}</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                        <th className="px-5 py-3.5">Nomor Faktur</th>
                        <th className="px-4 py-3.5">Pelanggan</th>
                        <th className="px-4 py-3.5">Jatuh Tempo</th>
                        <th className="px-4 py-3.5 text-right">Total Faktur</th>
                        <th className="px-4 py-3.5 text-right">Sisa Piutang</th>
                        <th className="px-5 py-3.5 text-center">Umur Piutang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedAging.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-10 text-slate-400">
                            Semua faktur pada periode ini sudah lunas!
                          </td>
                        </tr>
                      ) : (
                        paginatedAging.map((inv: any) => (
                          <tr key={inv.id} className="hover:bg-slate-50/60">
                            <td className="px-5 py-3.5 font-mono font-bold text-indigo-600">{inv.invoiceNumber}</td>
                            <td className="px-4 py-3.5">
                              <p className="font-bold text-slate-900">{inv.customerName}</p>
                              <p className="text-[10px] text-slate-400">{inv.customerCode}</p>
                            </td>
                            <td className="px-4 py-3.5 text-slate-700 font-medium">{formatTanggal(inv.dueDate)}</td>
                            <td className="px-4 py-3.5 text-right text-slate-600">{formatRupiah(inv.totalAmount)}</td>
                            <td className="px-4 py-3.5 text-right font-extrabold text-rose-600">
                              {formatRupiah(inv.balanceAmount)}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  inv.overdueDays > 30
                                    ? 'bg-rose-50 text-rose-700'
                                    : inv.overdueDays > 0
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {inv.overdueDays > 0 && <AlertTriangle className="w-3 h-3" />}
                                {inv.agingLabel}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  totalItems={agingInvoices.length}
                  currentPage={agingPage}
                  pageSize={agingPageSize}
                  onPageChange={setAgingPage}
                  onPageSizeChange={setAgingPageSize}
                />
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: TOP PELANGGAN                                         */}
          {/* ============================================================ */}
          {activeTab === 'customers' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="px-5 py-3.5">Pelanggan</th>
                      <th className="px-4 py-3.5 text-center">Jml Faktur</th>
                      <th className="px-4 py-3.5 text-right">Total Tagihan</th>
                      <th className="px-4 py-3.5 text-right">Telah Dibayar</th>
                      <th className="px-4 py-3.5 text-right">Sisa Piutang</th>
                      <th className="px-5 py-3.5 text-center">Rasio Lunas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-10 text-slate-400">
                          Belum ada transaksi pelanggan pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      paginatedCustomers.map((c: any) => {
                        const pct = c.totalBilled > 0 ? Math.round((c.totalPaid / c.totalBilled) * 100) : 0;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/60">
                            <td className="px-5 py-3.5">
                              <p className="font-bold text-slate-900">{c.name}</p>
                              <p className="text-[10px] text-slate-400">{c.code}</p>
                            </td>
                            <td className="px-4 py-3.5 text-center font-semibold text-slate-700">{c.invoiceCount}</td>
                            <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                              {formatRupiah(c.totalBilled)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold text-emerald-600">
                              {formatRupiah(c.totalPaid)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold text-rose-600">
                              {formatRupiah(c.balance)}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span className="px-2 py-0.5 rounded-full bg-purple-50 text-[#7033F5] text-[10px] font-bold">
                                {pct}%
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                totalItems={topCustomers.length}
                currentPage={custPage}
                pageSize={custPageSize}
                onPageChange={setCustPage}
                onPageSizeChange={setCustPageSize}
              />
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: PIPELINE & KONVERSI CRM                               */}
          {/* ============================================================ */}
          {activeTab === 'pipeline' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                  <h2 className="text-xs font-bold text-slate-500 uppercase">Konversi Prospek</h2>
                  <div className="flex items-baseline gap-2.5 mt-2">
                    <span className="text-3xl font-extrabold text-[#7033F5]">{metrics.leadConversionRate || 0}%</span>
                    <span className="text-xs text-slate-500">
                      ({metrics.convertedLeads || 0} / {metrics.totalLeads || 0} prospek)
                    </span>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                  <h2 className="text-xs font-bold text-slate-500 uppercase">Persetujuan Penawaran</h2>
                  <div className="flex items-baseline gap-2.5 mt-2">
                    <span className="text-3xl font-extrabold text-emerald-600">{metrics.quotationWinRate || 0}%</span>
                    <span className="text-xs text-slate-500">
                      ({metrics.approvedQuotations || 0} / {metrics.totalQuotations || 0} penawaran)
                    </span>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                  <h2 className="text-xs font-bold text-slate-500 uppercase">Basis Pelanggan Aktif</h2>
                  <div className="flex items-baseline gap-2.5 mt-2">
                    <span className="text-3xl font-extrabold text-slate-900">{metrics.totalCustomers || 0}</span>
                    <span className="text-xs text-slate-500">Pelanggan terdaftar</span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                <h2 className="text-sm font-bold text-slate-900 mb-4">
                  Distribusi Nilai Pipeline per Tahapan Penjualan
                </h2>
                <div className="space-y-3">
                  {pipelineStages.map((s: any) => {
                    const totalAll = pipelineStages.reduce((sum: number, item: any) => sum + item.totalValue, 0);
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
                            className="h-full bg-[#7033F5] rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
