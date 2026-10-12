'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';

interface AppShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export default function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthenticated');
        return res.json();
      })
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-medium tracking-wide">Memuat Elevore CRM...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-100/70 font-sans text-slate-800">
      {/* Sidebar Navigasi Kiri */}
      <Sidebar user={user} />

      {/* Konten Utama Kanan */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Header title={title} subtitle={subtitle} user={user}>
          {actions}
        </Header>
        <main className="p-6 md:p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
