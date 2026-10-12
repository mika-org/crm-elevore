'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  ShoppingBag,
  Package,
  Users2,
  FileText,
  Calendar,
  ChevronDown,
  ChevronRight,
  LogOut,
  Award,
  ArrowUpRight,
  Receipt,
  CreditCard,
  BarChart3,
  Settings,
  History,
} from 'lucide-react';

interface SidebarProps {
  user?: {
    name: string;
    email: string;
    role: string;
  } | null;
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [crmOpen, setCrmOpen] = useState(true);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      router.push('/login');
    }
  };

  return (
    <aside className="w-64 bg-white flex flex-col shrink-0 min-h-screen border-r border-purple-100/60 select-none py-6 px-4">
      {/* Brand Header Sesuai Netrotive CRM */}
      <div className="flex items-center justify-between px-2 mb-8">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          {/* Logo Spiral Ungu */}
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-purple-500/30 group-hover:scale-105 transition-transform">
            <svg
              className="w-4 h-4 fill-current"
              viewBox="0 0 24 24"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
          </div>
          <div>
            <h1 className="font-extrabold text-base text-slate-900 tracking-tight leading-none group-hover:text-purple-600 transition-colors">
              Elevore CRM
            </h1>
          </div>
        </Link>

        {/* Tombol Collapse Icon Mini */}
        <button
          type="button"
          className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          title="Sembunyikan menu"
        >
          <span className="text-[10px] font-bold">&laquo;</span>
        </button>
      </div>

      {/* Navigasi List */}
      <div className="flex-1 space-y-6 overflow-y-auto pr-1">
        <div>
          <p className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-2">
            Overview
          </p>

          <nav className="space-y-1 text-xs font-semibold">
            {/* Dashboard / Dasbor */}
            <Link
              href="/dashboard"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname === '/dashboard'
                  ? 'bg-[#F2EDFE] text-[#7033F5] shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            {/* Faktur / Orders */}
            <Link
              href="/faktur"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/faktur')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4" />
                <span>Orders / Faktur</span>
              </div>
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                3
              </span>
            </Link>

            {/* Produk & Jasa */}
            <Link
              href="/produk"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/produk')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Products</span>
            </Link>

            {/* CRM Group (Expandable) */}
            <div>
              <button
                type="button"
                onClick={() => setCrmOpen(!crmOpen)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                  pathname.startsWith('/pelanggan') || pathname.startsWith('/prospek') || pathname.startsWith('/alur-penjualan')
                    ? 'text-[#7033F5] font-bold'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Users2 className="w-4 h-4" />
                  <span>CRM</span>
                </div>
                {crmOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {crmOpen && (
                <div className="ml-7 pl-2 border-l border-slate-200 mt-1 space-y-1">
                  <Link
                    href="/pelanggan"
                    className={`block py-1.5 px-2 rounded-lg text-xs transition-colors ${
                      pathname.startsWith('/pelanggan')
                        ? 'text-[#7033F5] font-bold bg-purple-50'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Customers
                  </Link>
                  <Link
                    href="/prospek"
                    className={`block py-1.5 px-2 rounded-lg text-xs transition-colors ${
                      pathname.startsWith('/prospek')
                        ? 'text-[#7033F5] font-bold bg-purple-50'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Leads / Prospek
                  </Link>
                  <Link
                    href="/alur-penjualan"
                    className={`block py-1.5 px-2 rounded-lg text-xs transition-colors ${
                      pathname.startsWith('/alur-penjualan')
                        ? 'text-[#7033F5] font-bold bg-purple-50'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Sales Pipeline
                  </Link>
                </div>
              )}
            </div>

            {/* Surat Penawaran / Campaign */}
            <Link
              href="/penawaran"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/penawaran')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Quotations</span>
            </Link>

            {/* Riwayat Pembayaran */}
            <Link
              href="/pembayaran"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/pembayaran')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Payments</span>
            </Link>

            {/* Laporan */}
            <Link
              href="/laporan"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/laporan')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Reports</span>
            </Link>

            {/* Riwayat Aktivitas */}
            <Link
              href="/aktivitas"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/aktivitas')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Activities</span>
            </Link>

            {/* Pengaturan */}
            <Link
              href="/pengaturan"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                pathname.startsWith('/pengaturan')
                  ? 'bg-[#F2EDFE] text-[#7033F5]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* ========================================================= */}
      {/* Upgrade to Pro Card Banner (PERSIS MOCKUP Netrotive CRM)   */}
      {/* ========================================================= */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#6C2BD9] via-[#7C3AED] to-[#4F46E5] text-white p-4 shadow-lg shadow-purple-500/25 text-center">
          {/* Badge Medali Rosette di atas kartu */}
          <div className="w-12 h-12 mx-auto -mt-1 mb-2 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center backdrop-blur-md shadow-md">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 to-amber-200 flex items-center justify-center text-purple-900 font-bold shadow-inner">
              👑
            </div>
          </div>

          <h3 className="font-extrabold text-xs text-white tracking-tight">Upgrade to Pro</h3>
          <p className="text-[10px] text-purple-200 mt-1 leading-snug">
            Maximize your sales with our pro plan
          </p>

          <button
            type="button"
            onClick={() => alert('Elevore Enterprise Cloud aktif.')}
            className="mt-3 w-full py-1.5 px-3 rounded-xl bg-white hover:bg-purple-50 text-[#6C2BD9] text-[11px] font-bold shadow-sm transition-all flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>Upgrade to Pro</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Tombol Logout Minimalis */}
        <button
          onClick={handleLogout}
          className="w-full mt-3 flex items-center justify-center gap-2 py-2 text-[11px] font-semibold text-slate-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </aside>
  );
}
