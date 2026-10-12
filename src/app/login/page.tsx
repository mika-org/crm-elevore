'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Check, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e?: React.FormEvent, customEmail?: string, customPassword?: string) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    const submitEmail = customEmail || email;
    const submitPassword = customPassword || password;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submitEmail, password: submitPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Email atau kata sandi tidak sesuai.');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat masuk.');
      setLoading(false);
    }
  };

  const handleQuickLogin = (roleEmail: string, rolePass: string) => {
    setEmail(roleEmail);
    setPassword(rolePass);
    handleLogin(undefined, roleEmail, rolePass);
  };

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center p-3 sm:p-6 lg:p-8">
      {/* Container utama dengan rounded besar sesuai mockup */}
      <div className="w-full max-w-6xl bg-white rounded-[32px] overflow-hidden shadow-2xl border border-slate-200/80 grid grid-cols-1 lg:grid-cols-2 min-h-[640px]">
        {/* ============================================================== */}
        {/* KOLOM KIRI: DARK SAAS HERO DENGAN AMBIENT GLOW & GLASS CARD   */}
        {/* ============================================================== */}
        <div className="relative bg-[#0c100e] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between overflow-hidden">
          {/* Subtle Grid Pattern Overlay */}
          <div
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }}
          />

          {/* Ambient Lighting Orbs */}
          <div className="absolute -top-16 -right-16 w-80 h-80 bg-[#a3e635]/25 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-[#8b5cf6]/25 rounded-full blur-[100px] pointer-events-none" />

          {/* Bagian Atas: Badge & Typo */}
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/10 text-[11px] font-medium text-slate-300 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-[#a3e635] animate-pulse" />
              <span>Platform Terpadu Elevore CRM</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
                Kelola setiap deal <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400">
                  dalam satu CRM bersih.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-400 font-normal leading-relaxed max-w-md">
                Elevore CRM mengotomasi pencatatan prospek, surat penawaran harga, hingga faktur dan piutang. Kendalikan setiap transaksi bisnis dengan presisi dan percaya diri.
              </p>
            </div>
          </div>

          {/* Bagian Bawah: Floating Glassmorphism Preview Card (Persis mockup Image 2) */}
          <div className="relative z-10 mt-10">
            <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.12] rounded-2xl p-4 sm:p-5 shadow-2xl max-w-md space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Aktivitas Terbaru · Diskusi PT Nusantara
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#a3e635] text-black">
                  3 pembaruan siap
                </span>
              </div>

              {/* Item 1 */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#a3e635]/15 text-[#a3e635] flex items-center justify-center shrink-0">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Tahap Alur Penjualan</p>
                    <p className="text-[11px] text-slate-400">Pendekatan &rarr; Proposal Penawaran</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium border border-white/10 transition-colors"
                >
                  Setujui
                </button>
              </div>

              {/* Item 2 */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Langkah Berikutnya</p>
                    <p className="text-[11px] text-slate-400">Kirim Penawaran SP-202610</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium border border-white/10 transition-colors"
                >
                  Setujui
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* KOLOM KANAN: FORM MASUK MINIMALIS BERSIH (PERSIS MOCKUP)      */}
        {/* ============================================================== */}
        <div className="bg-white p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            {/* Header Form */}
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Selamat Datang Kembali
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Masuk ke ruang kerja Anda.
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-2">
                Kelola prospek, surat penawaran, dan penagihan faktur secara terpadu tanpa kehilangan kendali.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Form Input */}
            <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Email Kantor
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@elevore.id"
                    className="w-full bg-slate-50 hover:bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:bg-white transition-all pr-10"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => alert('Gunakan opsi akun demo di bawah untuk masuk langsung.')}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ketik kata sandi Anda"
                    className="w-full bg-slate-50 hover:bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:bg-white transition-all pr-10"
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

              {/* Tombol Sign In Hitam Pekat Sesuai Mockup */}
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

            {/* Separator */}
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
                onClick={() => handleQuickLogin('admin@elevore.id', 'admin123')}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-center transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-slate-900 group-hover:text-indigo-600">Super Admin</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Semua Akses</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('sales@elevore.id', 'sales123')}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-center transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-slate-900 group-hover:text-emerald-600">Tim Sales</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Prospek & Deal</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('finance@elevore.id', 'finance123')}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-center transition-all cursor-pointer group"
              >
                <p className="text-[11px] font-bold text-slate-900 group-hover:text-amber-600">Keuangan</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Faktur & Kas</p>
              </button>
            </div>

            {/* Footer Trust Badge */}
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
