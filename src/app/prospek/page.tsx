'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import {
  UserCheck,
  Plus,
  Search,
  Filter,
  ArrowRight,
  Trash2,
  Edit2,
  Building,
  Mail,
  Phone,
  CheckCircle,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';

export default function LeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    contactName: '',
    company: '',
    email: '',
    phone: '',
    source: 'WEBSITE',
    status: 'BARU',
    estimatedValue: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchLeads = async () => {
    try {
      const url = new URL('/api/leads', window.location.origin);
      if (statusFilter !== 'ALL') url.searchParams.set('status', statusFilter);
      if (search) url.searchParams.set('q', search);

      const res = await fetch(url.toString());
      const data = await res.json();
      setLeads(data.leads || []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [statusFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsModalOpen(false);
        setFormData({
          title: '',
          contactName: '',
          company: '',
          email: '',
          phone: '',
          source: 'WEBSITE',
          status: 'BARU',
          estimatedValue: '',
          notes: '',
        });
        fetchLeads();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvert = async (leadId: string) => {
    if (!confirm('Konversi prospek ini menjadi Pelanggan dan buat Peluang di Alur Penjualan?')) return;
    try {
      const res = await fetch(`/api/leads/${leadId}/convert`, { method: 'POST' });
      if (res.ok) {
        alert('Prospek berhasil dikonversi menjadi Pelanggan!');
        fetchLeads();
      }
    } catch (err) {
      alert('Gagal mengonversi prospek.');
    }
  };

  const handleDelete = async (leadId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus prospek ini?')) return;
    try {
      await fetch(`/api/leads/${leadId}`, { method: 'DELETE' });
      fetchLeads();
    } catch (err) {
      alert('Gagal menghapus prospek.');
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'BARU':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">Baru</span>;
      case 'DIHUBUNGI':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">Dihubungi</span>;
      case 'KUALIFIKASI':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">Kualifikasi</span>;
      case 'DIKONVERSI':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">Dikonversi</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">{status}</span>;
    }
  };

  return (
    <AppShell
      title="Manajemen Prospek (Leads)"
      subtitle="Kelola prospek calon klien dan konversi menjadi pelanggan aktif"
      actions={
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Prospek</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Filter & Pencarian */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari prospek atau nama kontak..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Semua Status</option>
              <option value="BARU">Baru</option>
              <option value="DIHUBUNGI">Dihubungi</option>
              <option value="KUALIFIKASI">Kualifikasi</option>
              <option value="DIKONVERSI">Dikonversi</option>
              <option value="TIDAK_MEMENUHI_SYARAT">Tidak Memenuhi Syarat</option>
            </select>
          </div>
        </div>

        {/* Tabel Data Prospek */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3.5">Prospek / Judul</th>
                  <th className="px-4 py-3.5">Perusahaan & Kontak</th>
                  <th className="px-4 py-3.5">Estimasi Nilai</th>
                  <th className="px-4 py-3.5">Sumber</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400">
                      Memuat daftar prospek...
                    </td>
                  </tr>
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      Belum ada data prospek yang sesuai.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{lead.title}</p>
                        {lead.notes && (
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{lead.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-800">{lead.contactName}</p>
                        <p className="text-[11px] text-slate-500">{lead.company || '-'}</p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                          {lead.email && <span>{lead.email}</span>}
                          {lead.phone && <span>• {lead.phone}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {formatRupiah(lead.estimatedValue)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 font-medium">
                        {lead.source}
                      </td>
                      <td className="px-4 py-3.5">{statusBadge(lead.status)}</td>
                      <td className="px-4 py-3.5 text-slate-400">
                        {formatTanggal(lead.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {lead.status !== 'DIKONVERSI' ? (
                            <button
                              onClick={() => handleConvert(lead.id)}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors"
                              title="Konversi ke Pelanggan"
                            >
                              <span>Konversi</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium italic">
                              Pelanggan Aktif
                            </span>
                          )}
                          <button
                            onClick={() => handleDelete(lead.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="Hapus Prospek"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Tambah Prospek */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Tambah Prospek Baru"
        subtitle="Masukkan rincian kebutuhan dan kontak calon pelanggan"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Judul Prospek / Kebutuhan *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Contoh: Pengadaan Aplikasi ERP & CRM"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Kontak *</label>
              <input
                type="text"
                required
                value={formData.contactName}
                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                placeholder="Nama PIC"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Perusahaan / Organisasi</label>
              <input
                type="text"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                placeholder="Nama PT / CV"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="pic@perusahaan.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nomor Telepon / WhatsApp</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="0812xxxxxxxx"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estimasi Nilai Proyek (IDR)</label>
              <input
                type="number"
                value={formData.estimatedValue}
                onChange={(e) => setFormData({ ...formData, estimatedValue: e.target.value })}
                placeholder="Contoh: 50000000"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sumber Prospek</label>
              <select
                value={formData.source}
                onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value="WEBSITE">Website</option>
                <option value="REFERRAL">Rujukan (Referral)</option>
                <option value="SOSIAL_MEDIA">Media Sosial</option>
                <option value="IKLAN">Iklan Online</option>
                <option value="LANGSUNG">Penjualan Langsung</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Kebutuhan</label>
            <textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Rangkuman komunikasi atau preferensi klien..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Prospek'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
