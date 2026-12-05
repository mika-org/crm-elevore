'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Repeat,
  CheckCheck,
  RefreshCw,
} from 'lucide-react';
import { formatTanggal } from '@/lib/formatters';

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
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loadingNotif, setLoadingNotif] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    setLoadingNotif(true);
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch {
    } finally {
      setLoadingNotif(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const saved = localStorage.getItem('elevore_read_notifs');
    if (saved) {
      try {
        setReadIds(JSON.parse(saved));
      } catch {}
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    localStorage.setItem('elevore_read_notifs', JSON.stringify(allIds));
  };

  const markOneRead = (id: string) => {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    localStorage.setItem('elevore_read_notifs', JSON.stringify(next));
  };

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

        {/* Popover Notifikasi Real */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen(!notifOpen);
              setProfileOpen(false);
            }}
            className="relative w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
            title="Notifikasi Sistem"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] px-1 py-0.5 bg-rose-500 text-white rounded-full text-[9px] font-extrabold leading-none shadow-xs text-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Notifikasi Sistem</h3>
                  <p className="text-[10px] text-slate-400">
                    {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua notifikasi telah dibaca'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={fetchNotifications}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="Muat ulang notifikasi"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingNotif ? 'animate-spin' : ''}`} />
                  </button>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-[#7033F5] text-[10px] font-bold cursor-pointer"
                    >
                      <CheckCheck className="w-3 h-3" />
                      <span>Tandai dibaca</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Tidak ada tagihan jatuh tempo atau notifikasi aktif saat ini.
                  </div>
                ) : (
                  notifications.map((n) => {
                    const isRead = readIds.includes(n.id);
                    return (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => {
                          markOneRead(n.id);
                          setNotifOpen(false);
                        }}
                        className={`flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors ${
                          isRead ? 'opacity-65' : 'bg-purple-50/20'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            n.severity === 'danger'
                              ? 'bg-rose-50 text-rose-600'
                              : n.severity === 'warning'
                                ? 'bg-amber-50 text-amber-600'
                                : 'bg-purple-50 text-[#7033F5]'
                          }`}
                        >
                          {n.severity === 'danger' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : n.severity === 'info' ? (
                            <Repeat className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-bold text-slate-900 truncate">{n.title}</p>
                            {!isRead && <span className="w-1.5 h-1.5 rounded-full bg-[#7033F5] shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{formatTanggal(n.date)}</p>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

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
