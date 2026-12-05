'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Lock, Eye, EyeOff, ShieldCheck, CheckCircle2, TrendingUp, Receipt, FileText } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e?: React.FormEvent, customUsername?: string, customPassword?: string) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    const submitUsername = customUsername || username;
    const submitPassword = customPassword || password;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: submitUsername, password: submitPassword }),
      });

      const rawText = await res.text();
      let data: { error?: string; success?: boolean } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(`Respons server tidak valid (HTTP ${res.status}). Silakan muat ulang halaman dan coba lagi.`);
        }
      }

      if (!res.ok) {
        throw new Error(data.error || `Gagal masuk (HTTP ${res.status}).`);
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat masuk.');
      setLoading(false);
    }
  };

  const handleQuickLogin = (roleUsername: string, rolePass: string) => {
    setUsername(roleUsername);
    setPassword(rolePass);
    handleLogin(undefined, roleUsername, rolePass);
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f0fd] flex items-center justify-center p-3 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl bg-white rounded-[32px] overflow-hidden shadow-2xl border border-purple-100/60 grid grid-cols-1 lg:grid-cols-2 min-h-[600px]">
        {/* ============================================================== */}
        {/* KOLOM KIRI: DARK SAAS HERO BERSIH & AMBIENT LIGHTING          */}
        {/* ============================================================== */}
        <div className="relative bg-[#0c100e] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between overflow-hidden">
          {/* Subtle Grid Pattern Overlay */}
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
              backgroundSize: '36px 36px',
            }}
          />

          {/* Ambient Lighting Orbs */}
          <div className="absolute -top-16 -right-16 w-80 h-80 bg-[#a3e635]/20 rounded-full blur-[90px] pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-[#7033F5]/25 rounded-full blur-[90px] pointer-events-none" />

          {/* Header & Typo Utama */}
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/10 text-[11px] font-medium text-slate-300 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-[#a3e635] animate-pulse" />
              <span>Platform Resmi Elevore CRM</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
                Kelola seluruh bisnis <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400">
                  dalam satu CRM bersih.
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 font-normal leading-relaxed max-w-md">
                Elevore CRM mengintegrasikan pengelolaan prospek, pembuatan surat penawaran harga, pemantauan alur penjualan, hingga penerbitan faktur dan pencatatan pembayaran dalam standar bisnis Indonesia.
              </p>
            </div>
          </div>

          {/* Fitur Utama Singkat (Bersih Tanpa Dummy Card) */}
          <div className="relative z-10 mt-10 space-y-3 pt-6 border-t border-white/10">
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <span>Manajemen Prospek & Pelanggan dengan Konversi Instan</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <div className="w-6 h-6 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <span>Pembuatan Surat Penawaran & Ekspor PDF Otomatis</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <Receipt className="w-3.5 h-3.5" />
              </div>
              <span>Pelacakan Piutang Usaha & Pembayaran Terintegrasi</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* KOLOM KANAN: FORM LOGIN BERSIH                                */}
        {/* ============================================================== */}
        <div className="bg-white p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Selamat Datang Kembali
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Masuk ke ruang kerja Anda.
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-2">
                Kelola prospek, surat penawaran, dan penagihan faktur secara terpadu.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username Anda"
                    className="w-full bg-slate-50 hover:bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7033F5] focus:bg-white transition-all pr-10"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ketik kata sandi Anda"
                    className="w-full bg-slate-50 hover:bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7033F5] focus:bg-white transition-all pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-950 hover:bg-black text-white font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <span>Masuk ke Dasbor</span>
                )}
              </button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-[11px] text-slate-400">
                <span className="bg-white px-3 font-medium">atau masuk cepat sebagai akun demo</span>
              </div>
            </div>

            {/* Quick Demo Login Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'admin123')}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-[#7033F5] bg-white hover:bg-purple-50/50 text-center transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-slate-900 group-hover:text-[#7033F5]">Super Admin</p>
                <p className="text-[10px] text-slate-400 mt-0.5">@admin</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('sales', 'sales123')}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-500 bg-white hover:bg-emerald-50/50 text-center transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-slate-900 group-hover:text-emerald-600">Tim Sales</p>
                <p className="text-[10px] text-slate-400 mt-0.5">@sales</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('finance', 'finance123')}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-amber-500 bg-white hover:bg-amber-50/50 text-center transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-slate-900 group-hover:text-amber-600">Keuangan</p>
                <p className="text-[10px] text-slate-400 mt-0.5">@finance</p>
              </button>
            </div>

            <div className="pt-2 text-center flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Sistem aman terenkripsi & data bisnis Anda terlindungi.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
