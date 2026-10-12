'use client';

import React from 'react';
import { Bell, Search, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  user?: {
    name: string;
    email: string;
    role: string;
  } | null;
  children?: React.ReactNode;
}

export default function Header({ title, subtitle, user, children }: HeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {children}

        <div className="h-6 w-px bg-slate-200 hidden md:block" />

        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
          <span>{user?.name || 'Admin'}</span>
          <span className="text-slate-400">|</span>
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{user?.role || 'ADMIN'}</span>
        </div>
      </div>
    </header>
  );
}
