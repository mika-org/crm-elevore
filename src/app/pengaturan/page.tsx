'use client';

import React, { useEffect, useState, useRef } from 'react';
import AppShell from '@/components/AppShell';
import {
  Building,
  CreditCard,
  FileText,
  CheckCircle2,
  Save,
  HardDrive,
  Percent,
  Upload,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';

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
    logoUrl: null,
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
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setSuccessMsg('');

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg('Format logo harus PNG, JPG, WEBP, atau SVG.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Ukuran logo maksimal 2MB.');
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', 'LOGO');

      const uploadRes = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok || !uploadData.file?.url) {
        throw new Error(uploadData.error || 'Gagal mengunggah logo.');
      }

      const updatedSettings = { ...settings, logoUrl: uploadData.file.url };
      setSettings(updatedSettings);

      // Langsung simpan logoUrl ke pengaturan perusahaan
      const saveRes = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings),
      });
      if (saveRes.ok) {
        setSuccessMsg('Logo perusahaan berhasil diunggah dan disimpan!');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengunggah logo.');
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    const updatedSettings = { ...settings, logoUrl: null };
    setSettings(updatedSettings);
    try {
      const saveRes = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings),
      });
      if (saveRes.ok) {
        setSuccessMsg('Logo perusahaan berhasil dihapus.');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSuccessMsg('Pengaturan perusahaan berhasil diperbarui!');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg('Gagal menyimpan pengaturan perusahaan.');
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

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {/* Bagian 0: Logo Perusahaan */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <ImageIcon className="w-4 h-4 text-[#7033F5]" />
              <h2 className="text-sm font-bold text-slate-900">Logo Perusahaan</h2>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {settings.logoUrl ? (
                  <img
                    src={settings.logoUrl}
                    alt="Logo Perusahaan"
                    className="w-full h-full object-contain p-2"
                  />
                ) : (
                  <div className="text-center text-slate-400 px-2">
                    <ImageIcon className="w-7 h-7 mx-auto mb-1 opacity-50" />
                    <span className="text-[10px] font-medium block">Belum ada logo</span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 flex-1">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Unggah Logo Resmi Perusahaan</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Format yang didukung: PNG, JPG, WEBP, atau SVG. Ukuran maksimal 2MB. Disarankan latar transparan.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'Mengunggah...' : settings.logoUrl ? 'Ganti Logo' : 'Upload Logo'}</span>
                  </button>

                  {settings.logoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Logo</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Website Perusahaan</label>
                <input
                  type="text"
                  value={settings.website || ''}
                  onChange={(e) => setSettings({ ...settings, website: e.target.value })}
                  placeholder="Contoh: Elevore.web.id"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={settings.email || ''}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  placeholder="admin@elevore.web.id"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={settings.phone || ''}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  placeholder="+62 857-2424-4474"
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

          {/* Bagian 2: Pengaturan Pajak (Tax Global) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Percent className="w-4 h-4 text-[#7033F5]" />
              <h2 className="text-sm font-bold text-slate-900">Pengaturan Pajak (Tax Global)</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tarif PPN Global Default (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={settings.defaultTaxRate ?? 11}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultTaxRate: e.target.value === '' ? '' : Number(e.target.value),
                    })
                  }
                  placeholder="Contoh: 11 (isi 0 jika Non-PPN)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                />
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {[
                    { label: '0% (Non-PPN)', value: 0 },
                    { label: '11% (PPN Standar)', value: 11 },
                    { label: '12%', value: 12 },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setSettings({ ...settings, defaultTaxRate: preset.value })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        Number(settings.defaultTaxRate) === preset.value
                          ? 'bg-purple-50 border-[#7033F5] text-[#7033F5]'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Otomatis diterapkan sebagai tarif PPN awal saat membuat Surat Penawaran &amp; Faktur baru (tetap bisa disesuaikan per dokumen).
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mata Uang Default</label>
                <select
                  value={settings.currency || 'IDR'}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                >
                  <option value="IDR">IDR - Rupiah Indonesia (Rp)</option>
                  <option value="USD">USD - US Dollar ($)</option>
                  <option value="SGD">SGD - Singapore Dollar (S$)</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Digunakan sebagai standar mata uang pada seluruh dokumen bisnis.
                </p>
              </div>
            </div>
          </div>

          {/* Bagian 3: Rekening Bank Resmi */}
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

          {/* Bagian 4: Ketentuan Standar Dokumen */}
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
