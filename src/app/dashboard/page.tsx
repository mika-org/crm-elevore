'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  Users,
  ShoppingBag,
  TrendingUp,
  CheckCircle2,
  Clock,
  ChevronDown,
  Trash2,
  Eye,
  ArrowUpRight,
  Receipt,
  Download,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/reports');
      const resData = await res.json();
      setData(resData);
      // Default hovered month adalah bulan saat ini
      const currentMonth = new Date().getMonth();
      setHoveredMonthIdx(currentMonth);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching dashboard reports:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const metrics = data?.metrics || {
    totalInvoiceAmount: 0,
    totalPaidAmount: 0,
    totalOutstanding: 0,
    totalOverdue: 0,
    totalCustomers: 0,
    runningOrdersCount: 0,
    completedOrdersCount: 0,
  };

  const monthlyStats = data?.monthlyStats || [];
  const donutBreakdown = data?.donutBreakdown || {
    finished: { count: 0, percent: 50 },
    inProgress: { count: 0, percent: 35 },
    notStarted: { count: 0, percent: 15 },
  };
  const recentOrders = data?.recentOrders || [];

  const selectedMonthData =
    hoveredMonthIdx !== null && monthlyStats[hoveredMonthIdx]
      ? monthlyStats[hoveredMonthIdx]
      : monthlyStats[new Date().getMonth()] || { month: 'Okt', sales: 0, profit: 0 };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* ============================================================== */}
        {/* BARIS 1: 4 KARTU KPI DENGAN DATA DATABASE REAL                */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* 1. Total Pelanggan (New Customer) */}
          <div className="bg-[#FFF8E7] p-5 rounded-2xl border border-amber-200/50 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-slate-700">Pelanggan Terdaftar</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">
                  {metrics.totalCustomers}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#FFAA2C] text-white flex items-center justify-center shadow-md shadow-orange-500/20">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#FFAA2C]">
              <span>Aktif di sistem</span>
              <Link href="/pelanggan" className="text-slate-500 hover:text-slate-800 font-semibold text-[11px]">
                Lihat Semua &rarr;
              </Link>
            </div>
          </div>

          {/* 2. Faktur Berjalan (Running Orders) */}
          <div className="bg-[#FDF0F5] p-5 rounded-2xl border border-pink-200/50 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-slate-700">Faktur Berjalan</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">
                  {metrics.runningOrdersCount}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#FF4E9A] text-white flex items-center justify-center shadow-md shadow-pink-500/20">
                <Clock className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#FF4E9A]">
              <span>Menunggu pelunasan</span>
              <Link href="/faktur?filter=outstanding" className="text-slate-500 hover:text-slate-800 font-semibold text-[11px]">
                Rincian &rarr;
              </Link>
            </div>
          </div>

          {/* 3. Pembayaran Masuk (Total Profit / Real Cash In) */}
          <div className="bg-[#F3EFFE] p-5 rounded-2xl border border-purple-200/50 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-slate-700">Pembayaran Diterima</p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-2 truncate">
                  {formatRupiah(metrics.totalPaidAmount)}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#7033F5] text-white flex items-center justify-center shadow-md shadow-purple-500/20 shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#7033F5]">
              <span>Kas masuk rekening</span>
              <Link href="/pembayaran" className="text-slate-500 hover:text-slate-800 font-semibold text-[11px]">
                Riwayat &rarr;
              </Link>
            </div>
          </div>

          {/* 4. Faktur Selesai / Lunas (Order Completed) */}
          <div className="bg-[#EDF9F4] p-5 rounded-2xl border border-emerald-200/50 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-slate-700">Faktur Lunas Selesai</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">
                  {metrics.completedOrdersCount}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#05C168] text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#05C168]">
              <span>Tuntas terbayar</span>
              <span className="text-slate-400 font-normal text-[11px]">100% Lunas</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BARIS 2: GRAFIK IKHTISAR PENJUALAN & LAPORAN RINGKAS          */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kolom Kiri: Sales Overview Dual Bar Chart (2 Span) */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-purple-100/60 shadow-xs flex flex-col justify-between relative">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Ikhtisar Penjualan & Pendapatan
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Arahkan kursor pada batang bulan untuk melihat rincian angka riil
                </p>
              </div>

              {/* Legenda Grafik */}
              <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7033F5]" />
                  <span>Pendapatan / Kas</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFAA2C]" />
                  <span>Nilai Tagihan</span>
                </div>
              </div>
            </div>

            {/* Tooltip Dinamis Sesuai Bulan yang Ditunjuk */}
            <div className="h-12 flex items-center justify-center">
              {selectedMonthData && (
                <div className="bg-[#1e1b4b] text-white px-4 py-1.5 rounded-xl shadow-lg border border-purple-400/20 flex items-center gap-4 text-xs animate-in fade-in duration-150">
                  <span className="font-bold text-purple-300">Bulan {selectedMonthData.month}:</span>
                  <span>Pendapatan: <strong className="text-emerald-400">{formatRupiah(selectedMonthData.profit)}</strong></span>
                  <span className="text-slate-400">|</span>
                  <span>Tagihan: <strong className="text-amber-300">{formatRupiah(selectedMonthData.sales)}</strong></span>
                </div>
              )}
            </div>

            {/* Area Visual Bar Chart */}
            <div className="pt-2">
              <div className="h-56 flex items-end justify-between gap-1.5 sm:gap-3 border-b border-slate-100 pb-2 px-1">
                {monthlyStats.map((item: any, idx: number) => {
                  const isHovered = hoveredMonthIdx === idx;
                  return (
                    <div
                      key={item.month}
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onClick={() => setHoveredMonthIdx(idx)}
                      className={`flex-1 flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer rounded-xl p-1 transition-all ${
                        isHovered ? 'bg-purple-50/70 scale-105' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-full flex items-end justify-center gap-1 h-44">
                        {/* Batang Ungu (Profit / Kas) */}
                        <div
                          className="w-2 sm:w-3.5 bg-[#7033F5] rounded-t-md transition-all duration-300"
                          style={{ height: `${item.profitPercent || 10}%` }}
                          title={`Kas Masuk: ${formatRupiah(item.profit)}`}
                        />
                        {/* Batang Oranye (Sales / Faktur) */}
                        <div
                          className="w-2 sm:w-3.5 bg-[#FFAA2C] rounded-t-md transition-all duration-300"
                          style={{ height: `${item.salesPercent || 10}%` }}
                          title={`Total Tagihan: ${formatRupiah(item.sales)}`}
                        />
                      </div>
                      <span className={`text-[11px] font-bold transition-colors ${isHovered ? 'text-[#7033F5]' : 'text-slate-400'}`}>
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Donut Chart Status Faktur (1 Span) */}
          <div className="bg-white rounded-2xl p-6 border border-purple-100/60 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Status Penagihan</h2>
                <p className="text-xs text-slate-400 mt-0.5">Proporsi penyelesaian faktur</p>
              </div>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Tahun Ini
              </span>
            </div>

            {/* Circular Donut Ring */}
            <div className="relative my-4 flex items-center justify-center">
              <svg className="w-48 h-48 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#F3E8FF"
                  strokeWidth="10"
                />
                {/* Segmen 1: Selesai (Pink `#FF4E9A`) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#05C168"
                  strokeWidth="10"
                  strokeDasharray={`${(donutBreakdown.finished.percent / 100) * 251.2} 251.2`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
                {/* Segmen 2: Berjalan (Orange `#FFAA2C`) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#FFAA2C"
                  strokeWidth="10"
                  strokeDasharray={`${(donutBreakdown.inProgress.percent / 100) * 251.2} 251.2`}
                  strokeDashoffset={`-${(donutBreakdown.finished.percent / 100) * 251.2}`}
                  strokeLinecap="round"
                />
                {/* Segmen 3: Draf (Blue `#7033F5`) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#7033F5"
                  strokeWidth="10"
                  strokeDasharray={`${(donutBreakdown.notStarted.percent / 100) * 251.2} 251.2`}
                  strokeDashoffset={`-${((donutBreakdown.finished.percent + donutBreakdown.inProgress.percent) / 100) * 251.2}`}
                  strokeLinecap="round"
                />
              </svg>

              {/* Teks di tengah Donut (Nilai Real dari Database) */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  {formatRupiah(metrics.totalInvoiceAmount)}
                </span>
                <span className="text-[10px] font-bold text-emerald-600 mt-1">
                  Total Seluruh Faktur
                </span>
              </div>
            </div>

            {/* Legenda Donut di Bawah */}
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-600 pt-3 border-t border-slate-100 text-center">
              <div>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#05C168] mb-1" />
                <p className="text-[10px] text-slate-400">Lunas</p>
                <p className="font-bold text-slate-900">{donutBreakdown.finished.count} ({donutBreakdown.finished.percent}%)</p>
              </div>
              <div>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#FFAA2C] mb-1" />
                <p className="text-[10px] text-slate-400">Berjalan</p>
                <p className="font-bold text-slate-900">{donutBreakdown.inProgress.count} ({donutBreakdown.inProgress.percent}%)</p>
              </div>
              <div>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#7033F5] mb-1" />
                <p className="text-[10px] text-slate-400">Draf</p>
                <p className="font-bold text-slate-900">{donutBreakdown.notStarted.count} ({donutBreakdown.notStarted.percent}%)</p>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BARIS 3: TABEL TRANSAKSI & FAKTUR TERKINI (DATA REAL DATABASE) */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl p-6 border border-purple-100/60 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Faktur & Transaksi Terkini
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Daftar transaksi faktur nyata tersimpan di database
              </p>
            </div>
            <Link
              href="/faktur"
              className="text-xs font-bold text-[#7033F5] hover:underline flex items-center gap-1"
            >
              <span>Lihat Semua Faktur</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold text-[11px]">
                  <th className="py-3 px-3 font-medium">No</th>
                  <th className="py-3 px-3 font-medium">No. Faktur</th>
                  <th className="py-3 px-3 font-medium">Tanggal</th>
                  <th className="py-3 px-3 font-medium">Produk / Layanan</th>
                  <th className="py-3 px-3 font-medium">Pelanggan</th>
                  <th className="py-3 px-3 font-medium text-right">Total Tagihan</th>
                  <th className="py-3 px-3 font-medium text-center">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                      Belum ada transaksi faktur tercatat.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order: any) => (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-3 font-semibold text-slate-400">{order.no}</td>
                      <td className="py-3.5 px-3 font-mono font-bold text-[#7033F5]">
                        {order.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500">{formatTanggal(order.date)}</td>
                      <td className="py-3.5 px-3 font-medium text-slate-800">
                        {order.productName}
                        {order.additionalItemsCount > 0 && (
                          <span className="text-[10px] text-slate-400 font-normal ml-1">
                            +{order.additionalItemsCount} lainnya
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-100 text-[#7033F5] flex items-center justify-center text-[10px] font-bold">
                            {order.customerName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 block leading-tight">{order.customerName}</span>
                            <span className="text-[10px] text-slate-400">{order.customerCode}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-extrabold text-slate-900 text-right">
                        {formatRupiah(order.amount)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold ${order.statusStyle}`}>
                          {order.statusLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-2 text-slate-400">
                          <Link
                            href="/faktur"
                            className="p-1 hover:text-[#7033F5] transition-colors"
                            title="Buka Halaman Faktur"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
