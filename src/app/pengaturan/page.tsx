'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Settings, Building, CreditCard, FileText, CheckCircle2, Save, HardDrive } from 'lucide-react';

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>({
    name: '',
    legalName: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    city: '',
    postalCode: '',
    taxNumber: '',
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    defaultTaxRate: 11,
    currency: 'IDR',
    termsQuotation: '',
    termsInvoice: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSuccessMsg('Pengaturan perusahaan berhasil diperbarui!');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Pengaturan Perusahaan"
      subtitle="Konfigurasi identitas bisnis, rekening bank, ketentuan dokumen, dan penyimpanan"
    >
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Memuat pengaturan...</div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6 text-xs">
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-emerald-800 text-xs font-medium animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Bagian 1: Identitas Perusahaan */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Identitas Resmi Perusahaan</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Perusahaan / Brand *</label>
                <input
                  type="text"
                  required
                  value={settings.name || ''}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Legal (PT / CV)</label>
                <input
                  type="text"
                  value={settings.legalName || ''}
                  onChange={(e) => setSettings({ ...settings, legalName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={settings.email || ''}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Telepon Kantor</label>
                <input
                  type="text"
                  value={settings.phone || ''}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NPWP Perusahaan</label>
                <input
                  type="text"
                  value={settings.taxNumber || ''}
                  onChange={(e) => setSettings({ ...settings, taxNumber: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Alamat Kantor</label>
                <input
                  type="text"
                  value={settings.address || ''}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kota & Kode Pos</label>
                <input
                  type="text"
                  value={settings.city || ''}
                  onChange={(e) => setSettings({ ...settings, city: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Bagian 2: Rekening Bank Resmi */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Rekening Resmi Pembayaran (Dicetak pada Faktur & Penawaran)</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Bank</label>
                <input
                  type="text"
                  value={settings.bankName || ''}
                  onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                  placeholder="Contoh: Bank Central Asia (BCA)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Rekening</label>
                <input
                  type="text"
                  value={settings.bankAccountNumber || ''}
                  onChange={(e) => setSettings({ ...settings, bankAccountNumber: e.target.value })}
                  placeholder="Contoh: 123-456-7890"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Atas Nama Rekening</label>
                <input
                  type="text"
                  value={settings.bankAccountName || ''}
                  onChange={(e) => setSettings({ ...settings, bankAccountName: e.target.value })}
                  placeholder="Contoh: PT Elevore Digital Solusindo"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Bagian 3: Ketentuan Standar Dokumen */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <FileText className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">Ketentuan Standar Dokumen (PDF)</h2>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Syarat & Ketentuan Surat Penawaran</label>
              <textarea
                rows={3}
                value={settings.termsQuotation || ''}
                onChange={(e) => setSettings({ ...settings, termsQuotation: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Instruksi & Ketentuan Faktur / Invoice</label>
              <textarea
                rows={3}
                value={settings.termsInvoice || ''}
                onChange={(e) => setSettings({ ...settings, termsInvoice: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Bagian 4: Penyimpanan File (Local Storage Driver Info) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <HardDrive className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">Konfigurasi Penyimpanan Berkas</h2>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl text-slate-600 text-xs space-y-1">
              <p>
                <span className="font-semibold text-slate-800">Driver Aktif:</span>{' '}
                <span className="font-mono text-indigo-600">local (Disk Server Lokal)</span>
              </p>
              <p>
                <span className="font-semibold text-slate-800">Direktori Penyimpanan:</span>{' '}
                <span className="font-mono text-slate-700">FILE_STORAGE_PATH (Dikonfigurasi melalui file .env)</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Berkas lampiran, bukti transfer, dan PDF dilindungi otorisasi server dan siap diekstensi ke S3 di masa mendatang.
              </p>
            </div>
          </div>

          {/* Tombol Simpan */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}</span>
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
