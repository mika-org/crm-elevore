'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Bell,
  MessageSquare,
  ChevronDown,
  User,
  Settings,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  user?: {
    username?: string;
    name: string;
    email?: string | null;
    role: string;
  } | null;
  children?: React.ReactNode;
}

export default function Header({ title, subtitle, user, children }: HeaderProps) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
    <header className="px-6 py-4 flex items-center justify-between gap-4 border-b border-purple-100/40 bg-white/80 backdrop-blur-md sticky top-0 z-20">
      {/* Kolom Pencarian Cepat */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari data di sistem..."
            className="w-full bg-[#f8fafc] hover:bg-slate-100/80 border border-slate-200/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#7033F5] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Bagian Kanan: Aksi Cepat & Popover Profil */}
      <div className="flex items-center gap-3">
        {children}

        {/* Ikon Notifikasi */}
        <button
          type="button"
          onClick={() => alert('Semua notifikasi sistem telah terbaca.')}
          className="relative w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
          title="Notifikasi"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-rose-500 text-white rounded-full text-[9px] font-extrabold leading-none shadow-xs">
            3
          </span>
        </button>

        {/* Profil Dropdown Popover */}
        <div className="relative pl-2 border-l border-slate-200" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7033F5] to-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-md shadow-purple-500/20">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-bold text-slate-900 leading-tight">
                {user?.name || 'Administrator'}
              </p>
              <p className="text-[10px] text-slate-400 font-medium">
                {user?.role === 'ADMIN' ? 'Super Admin' : user?.role || 'Pengguna'}
              </p>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform hidden sm:block ${profileOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Menu Popover Profil & Tombol Logout */}
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              {/* Info Pengguna */}
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.name || 'Administrator'}</p>
                <p className="text-[11px] text-slate-400 truncate">@{user?.username || 'admin'}</p>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-purple-50 text-[#7033F5] text-[10px] font-bold mt-1.5">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{user?.role || 'ADMIN'}</span>
                </div>
              </div>

              {/* Menu Links */}
              <div className="p-1 space-y-0.5">
                <Link
                  href="/pengaturan"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100/80 transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>Pengaturan Perusahaan</span>
                </Link>

                <Link
                  href="/aktivitas"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100/80 transition-colors"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Riwayat Aktivitas Saya</span>
                </Link>
              </div>

              {/* Tombol Logout */}
              <div className="p-1 border-t border-slate-100 mt-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar Sistem</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
