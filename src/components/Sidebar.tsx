'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  Receipt,
  UserCheck,
  Building2,
  GitBranch,
  FileText,
  CreditCard,
  Wallet,
  Package,
  BarChart3,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  user?: {
    username?: string;
    name: string;
    email?: string | null;
    role: string;
  } | null;
}

export default function Sidebar({ collapsed = false, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();

  // Menu navigasi langsung (tanpa sub-menu) berbahasa Indonesia & icon yang proper
  const menuItems = [
    { label: 'Dasbor', href: '/dashboard', icon: LayoutGrid },
    { label: 'Faktur & Piutang', href: '/faktur', icon: Receipt },
    { label: 'Prospek', href: '/prospek', icon: UserCheck },
    { label: 'Pelanggan', href: '/pelanggan', icon: Building2 },
    { label: 'Alur Penjualan', href: '/alur-penjualan', icon: GitBranch },
    { label: 'Surat Penawaran', href: '/penawaran', icon: FileText },
    { label: 'Pembayaran', href: '/pembayaran', icon: CreditCard },
    { label: 'Kas & Keuangan', href: '/keuangan', icon: Wallet },
    { label: 'Produk & Jasa', href: '/produk', icon: Package },
    { label: 'Laporan', href: '/laporan', icon: BarChart3 },
    { label: 'Riwayat Aktivitas', href: '/aktivitas', icon: History },
    { label: 'Pengaturan', href: '/pengaturan', icon: Settings },
  ];

  return (
    <aside
      className={`bg-white flex flex-col shrink-0 min-h-screen border-r border-purple-100/60 select-none py-6 transition-all duration-300 z-30 ${
        collapsed ? 'w-20 px-3' : 'w-64 px-4'
      }`}
    >
      {/* Brand Header & Tombol Minimize */}
      <div className={`flex items-center mb-8 ${collapsed ? 'justify-center' : 'justify-between px-2'}`}>
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#7033F5] to-indigo-500 flex items-center justify-center text-white shadow-md shadow-purple-500/30 group-hover:scale-105 transition-transform">
              <span className="font-extrabold text-sm tracking-wider">E</span>
            </div>
            <div>
              <h1 className="font-extrabold text-base text-slate-900 tracking-tight leading-none group-hover:text-[#7033F5] transition-colors">
                Elevore CRM
              </h1>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">Sistem Terpadu</p>
            </div>
          </Link>
        )}

        {collapsed && (
          <Link href="/dashboard" className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7033F5] to-indigo-500 flex items-center justify-center text-white shadow-md shadow-purple-500/30 mb-2">
            <span className="font-extrabold text-base">E</span>
          </Link>
        )}

        {/* Tombol Minimize Sidebar (Berfungsi dengan baik) */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-purple-100/80 text-slate-500 hover:text-[#7033F5] flex items-center justify-center transition-all cursor-pointer"
          title={collapsed ? 'Perluas Menu Sidebar' : 'Kecilkan Menu Sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigasi Menu Bersih Tanpa Sub-menu */}
      <div className="flex-1 space-y-1 overflow-y-auto pr-1">
        {!collapsed && (
          <p className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-2">
            Menu Utama
          </p>
        )}

        <nav className="space-y-1 text-xs font-semibold">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-[#F2EDFE] text-[#7033F5] shadow-xs font-bold'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#7033F5]' : 'text-slate-400'}`} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
