'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import {
  Users,
  ShoppingBag,
  TrendingUp,
  CheckCircle2,
  Lock,
  ChevronDown,
  Trash2,
  Edit2,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(4); // default May tooltip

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
    totalInvoiceAmount: 69930000,
    totalPaidAmount: 34965000,
    totalOutstanding: 34965000,
    totalOverdue: 0,
    totalCustomers: 68,
    totalLeads: 501,
  };

  // Mock data bulan untuk grafik Sales Overview sesuai gambar 1
  const monthlyChartData = [
    { month: 'Jan', profit: 45, sales: 30 },
    { month: 'Feb', profit: 55, sales: 40 },
    { month: 'Mar', profit: 65, sales: 70 },
    { month: 'Apr', profit: 60, sales: 45 },
    { month: 'May', profit: 100, sales: 80, tooltip: '$52,657.00 Net Profit' },
    { month: 'Jun', profit: 40, sales: 50 },
    { month: 'Jul', profit: 75, sales: 42 },
    { month: 'Aug', profit: 32, sales: 55 },
    { month: 'Sep', profit: 90, sales: 45 },
    { month: 'Oct', profit: 85, sales: 48 },
    { month: 'Nov', profit: 45, sales: 38 },
    { month: 'Dec', profit: 60, sales: 52 },
  ];

  // Recent Orders / Faktur Terkini sesuai desain Gambar 1
  const recentOrders = [
    {
      no: '01',
      id: '#512743',
      date: '06 Dec 2023',
      product: 'Ipad 64GB Black',
      customer: 'Jenny Wilson',
      avatarColor: 'bg-emerald-100 text-emerald-700',
      amount: '$1600',
      status: 'Order Pending',
      statusStyle: 'bg-rose-50 text-rose-600 border border-rose-100',
    },
    {
      no: '02',
      id: '#374255',
      date: '06 Dec 2023',
      product: 'Iphone 15 Pro Max 128GB Black',
      customer: 'Wade Warren',
      avatarColor: 'bg-amber-100 text-amber-700',
      amount: '$2299',
      status: 'Order Processing',
      statusStyle: 'bg-amber-50 text-amber-600 border border-amber-100',
    },
    {
      no: '03',
      id: '#975101',
      date: '06 Dec 2023',
      product: 'Mackbook Pro M1 Pro',
      customer: 'Cameron Williamson',
      avatarColor: 'bg-purple-100 text-purple-700',
      amount: '$3199',
      status: 'Order Shipped',
      statusStyle: 'bg-purple-50 text-[#7033F5] border border-purple-100',
    },
    {
      no: '04',
      id: '#358424',
      date: '06 Dec 2023',
      product: 'Asus Laptop Pro',
      customer: 'Robert Fox',
      avatarColor: 'bg-blue-100 text-blue-700',
      amount: '$999',
      status: 'Order Delivered',
      statusStyle: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
    },
    {
      no: '05',
      id: '#975201',
      date: '06 Dec 2023',
      product: 'Apple Watch Series 9',
      customer: 'Robert Fox',
      avatarColor: 'bg-indigo-100 text-indigo-700',
      amount: '$1600',
      status: 'Order Shipped',
      statusStyle: 'bg-purple-50 text-[#7033F5] border border-purple-100',
    },
    {
      no: '06',
      id: '#576196',
      date: '06 Dec 2023',
      product: 'Apple Pencil 2',
      customer: 'Robert Fox',
      avatarColor: 'bg-rose-100 text-rose-700',
      amount: '$99',
      status: 'Order Delivered',
      statusStyle: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
    },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* ============================================================== */}
        {/* BARIS 1: 4 KARTU KPI PASTEL (PERSIS MOCKUP GAMBAR 1)          */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* 1. New Customer (Kuning Pastel) */}
          <div className="bg-[#FFF8E7] p-5 rounded-2xl border border-amber-200/40 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-700">New Customer</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">68</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#FFAA2C] text-white flex items-center justify-center shadow-md shadow-orange-500/20">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#FFAA2C]">
              <span>10% ↗</span>
              <span className="text-slate-400 font-normal">| This month</span>
            </div>
          </div>

          {/* 2. Running Orders (Pink Pastel) */}
          <div className="bg-[#FDF0F5] p-5 rounded-2xl border border-pink-200/40 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-700">Running Orders</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">501</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#FF4E9A] text-white flex items-center justify-center shadow-md shadow-pink-500/20">
                <Lock className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#FF4E9A]">
              <span>10% ↗</span>
              <span className="text-slate-400 font-normal">| This month</span>
            </div>
          </div>

          {/* 3. Total Profit (Lavender Pastel) */}
          <div className="bg-[#F3EFFE] p-5 rounded-2xl border border-purple-200/40 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-700">Total Profit</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">$8.546</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#7033F5] text-white flex items-center justify-center shadow-md shadow-purple-500/20">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#7033F5]">
              <span>10% ↗</span>
              <span className="text-slate-400 font-normal">| This month</span>
            </div>
          </div>

          {/* 4. Order Completed (Mint Pastel) */}
          <div className="bg-[#EDF9F4] p-5 rounded-2xl border border-emerald-200/40 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-700">Order Completed</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-2">1,400</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#05C168] text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#05C168]">
              <span>10% ↗</span>
              <span className="text-slate-400 font-normal">| This month</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BARIS 2: SALES OVERVIEW DUAL BAR & SALES REPORTS DONUT CHART  */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kolom Kiri: Sales Overview Dual Bar Chart (2 Span) */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-purple-100/60 shadow-xs flex flex-col justify-between relative">
            {/* Header Chart & Legend */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Sales Overview</h2>
              <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7033F5]" />
                  <span>Profit</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFAA2C]" />
                  <span>Sales</span>
                </div>
              </div>
            </div>

            {/* Area Visual Dual Bar Chart */}
            <div className="relative pt-6">
              {/* Floating Tooltip Mockup (Meniru titik $52,657.00 Net Profit di atas bulan May) */}
              <div className="absolute top-0 left-[38%] -translate-x-1/2 bg-white px-3.5 py-1.5 rounded-xl border border-slate-200/80 shadow-lg text-center pointer-events-none z-10 animate-bounce duration-1000">
                <p className="text-[11px] font-extrabold text-slate-900">$52,657.00</p>
                <p className="text-[9px] font-medium text-slate-400">Net Profit</p>
                {/* Segitiga tooltip bawah */}
                <div className="w-2 h-2 bg-white border-r border-b border-slate-200/80 rotate-45 mx-auto -mb-2.5 mt-0.5" />
              </div>

              {/* Grid Bar */}
              <div className="h-56 flex items-end justify-between gap-2 border-b border-slate-100 pb-2 px-2">
                {monthlyChartData.map((item, index) => {
                  return (
                    <div
                      key={item.month}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-1 group cursor-pointer"
                      onMouseEnter={() => setHoveredMonth(index)}
                    >
                      <div className="w-full flex items-end justify-center gap-1 h-44">
                        {/* Bar Ungu (Profit) */}
                        <div
                          className="w-2.5 sm:w-3.5 bg-[#7033F5] rounded-t-md transition-all group-hover:brightness-110"
                          style={{ height: `${item.profit}%` }}
                        />
                        {/* Bar Oranye (Sales) */}
                        <div
                          className="w-2.5 sm:w-3.5 bg-[#FFAA2C] rounded-t-md transition-all group-hover:brightness-110"
                          style={{ height: `${item.sales}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-400 group-hover:text-slate-900 transition-colors">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Sales Reports Donut Chart (1 Span) */}
          <div className="bg-white rounded-2xl p-6 border border-purple-100/60 shadow-xs flex flex-col justify-between">
            {/* Header Donut */}
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Sales Reports</h2>
              <div className="flex items-center gap-1 text-xs font-semibold text-slate-400 cursor-pointer hover:text-slate-700">
                <span>This Year</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Circular Donut Ring Sesuai Gambar 1 */}
            <div className="relative my-6 flex items-center justify-center">
              <svg className="w-48 h-48 -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring Track */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#F3E8FF"
                  strokeWidth="10"
                />
                {/* Segmen 1: Finished (Pink / #FF4E9A) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#FF4E9A"
                  strokeWidth="10"
                  strokeDasharray="90 251.2"
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
                {/* Segmen 2: In Progress (Orange / #FFAA2C) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#FFAA2C"
                  strokeWidth="10"
                  strokeDasharray="65 251.2"
                  strokeDashoffset="-95"
                  strokeLinecap="round"
                />
                {/* Segmen 3: Not Started (Blue / #2563EB) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#2563EB"
                  strokeWidth="10"
                  strokeDasharray="70 251.2"
                  strokeDashoffset="-165"
                  strokeLinecap="round"
                />
              </svg>

              {/* Teks di tengah Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-900 tracking-tight">$75.5k</span>
                <span className="text-[10px] font-bold text-emerald-600 mt-0.5">
                  10% ↗ <span className="font-normal text-slate-400">+$150 today</span>
                </span>
              </div>
            </div>

            {/* Legend Donut di bawah */}
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFAA2C]" />
                <span className="text-[11px]">In Progress</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF4E9A]" />
                <span className="text-[11px]">Finished</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                <span className="text-[11px]">Not Started</span>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BARIS 3: RECENT ORDERS TABEL (PERSIS MOCKUP GAMBAR 1)          */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl p-6 border border-purple-100/60 shadow-xs">
          {/* Header Tabel */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Recent Orders</h2>
            <Link
              href="/faktur"
              className="text-xs font-bold text-[#7033F5] hover:underline flex items-center gap-1"
            >
              <span>See All</span>
            </Link>
          </div>

          {/* Tabel */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold text-[11px]">
                  <th className="py-3 px-3 font-medium">No</th>
                  <th className="py-3 px-3 font-medium">Order ID</th>
                  <th className="py-3 px-3 font-medium">Order Date</th>
                  <th className="py-3 px-3 font-medium">Product Name</th>
                  <th className="py-3 px-3 font-medium">Customers</th>
                  <th className="py-3 px-3 font-medium">Total Amount</th>
                  <th className="py-3 px-3 font-medium text-center">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-3 font-semibold text-slate-500">{order.no}</td>
                    <td className="py-3.5 px-3 font-semibold text-slate-500">{order.id}</td>
                    <td className="py-3.5 px-3 text-slate-500">{order.date}</td>
                    <td className="py-3.5 px-3 font-medium text-slate-800">{order.product}</td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-6 h-6 rounded-full ${order.avatarColor} flex items-center justify-center text-[10px] font-bold`}
                        >
                          {order.customer.charAt(0)}
                        </div>
                        <span className="font-semibold text-slate-800">{order.customer}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-800">{order.amount}</td>
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${order.statusStyle}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-2 text-slate-400">
                        <button
                          type="button"
                          className="hover:text-rose-600 transition-colors p-1"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          className="hover:text-purple-600 transition-colors p-1"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
