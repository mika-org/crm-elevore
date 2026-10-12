'use client';

import React from 'react';
import { Search, Bell, MessageSquare, ChevronDown } from 'lucide-react';

interface HeaderProps {
  title?: string;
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
    <header className="px-6 py-4 flex items-center justify-between gap-4 border-b border-purple-100/40 bg-white/70 backdrop-blur-md sticky top-0 z-20">
      {/* Search Input Bar Sesuai Netrotive CRM */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search..."
            className="w-full bg-[#f8fafc] hover:bg-slate-100/80 border border-slate-200/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#7033F5] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Bagian Kanan: Actions, Chat, Bell Badge & Profil */}
      <div className="flex items-center gap-3">
        {children}

        {/* Chat Icon Button */}
        <button
          type="button"
          className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        {/* Bell Notification Button with Red Badge 12 */}
        <button
          type="button"
          className="relative w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-rose-500 text-white rounded-full text-[9px] font-extrabold leading-none shadow-xs">
            12
          </span>
        </button>

        {/* User Profile Pill Avatar */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-md shadow-purple-500/20">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-slate-900 leading-tight">
              {user?.name || 'Bryan Adams'}
            </p>
            <p className="text-[10px] text-slate-400 font-medium">
              {user?.role === 'ADMIN' ? 'Manager' : user?.role || 'Manager'}
            </p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
        </div>
      </div>
    </header>
  );
}
