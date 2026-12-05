'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { Package, Plus, Search, Filter, Trash2, Edit2, CheckCircle2 } from 'lucide-react';
import { formatRupiah } from '@/lib/formatters';

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal Tambah State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    type: 'JASA',
    price: '',
    unit: 'paket',
  });
  const [submitting, setSubmitting] = useState(false);

  // Modal Edit State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({
    code: '',
    name: '',
    description: '',
    type: 'JASA',
    price: '',
    unit: 'paket',
  });

  const fetchProducts = async () => {
    try {
      const url = new URL('/api/products', window.location.origin);
      if (typeFilter !== 'ALL') url.searchParams.set('type', typeFilter);
      if (search) url.searchParams.set('q', search);

      const res = await fetch(url.toString());
      const data = await res.json();
      setProducts(data.products || []);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchProducts();
  }, [typeFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setFormData({
          code: '',
          name: '',
          description: '',
          type: 'JASA',
          price: '',
          unit: 'paket',
        });
        fetchProducts();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (p: any) => {
    setEditingId(p.id);
    setEditFormData({
      code: p.code,
      name: p.name,
      description: p.description || '',
      type: p.type,
      price: String(p.price),
      unit: p.unit,
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData),
      });

      if (res.ok) {
        setIsEditModalOpen(false);
        setEditingId(null);
        fetchProducts();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus produk / jasa ini dari katalog?')) return;
    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE' });
      fetchProducts();
    } catch {
      alert('Gagal menghapus produk.');
    }
  };

  return (
    <AppShell
      title="Produk & Jasa"
      subtitle="Katalog master produk, lisensi software, dan jasa layanan Elevore"
      actions={
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Item</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-purple-100/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kode atau nama item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-200/80 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#7033F5]"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#7033F5]"
            >
              <option value="ALL">Semua Tipe</option>
              <option value="PRODUK">Produk Lisensi</option>
              <option value="JASA">Jasa Layanan</option>
            </select>
          </div>
        </div>

        {/* Tabel Produk & Jasa */}
        <div className="bg-white rounded-2xl border border-purple-100/60 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3.5">Kode & Nama Item</th>
                  <th className="px-4 py-3.5">Deskripsi</th>
                  <th className="px-4 py-3.5">Tipe</th>
                  <th className="px-4 py-3.5">Satuan</th>
                  <th className="px-4 py-3.5 text-right">Harga Standar (IDR)</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400">
                      Memuat katalog produk & jasa...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">
                      Belum ada produk atau jasa terdaftar.
                    </td>
                  </tr>
                ) : (
                  products
                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                    .map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-[10px] font-bold text-[#7033F5] bg-purple-50 px-2 py-0.5 rounded">
                          {p.code}
                        </span>
                        <p className="font-bold text-slate-900 mt-1">{p.name}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 max-w-xs">
                        <p className="line-clamp-2">{p.description || '-'}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.type === 'JASA'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {p.type}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 font-medium">
                        / {p.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2 text-slate-400">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1 hover:text-[#7033F5] transition-colors cursor-pointer"
                            title="Edit Item"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Hapus Produk"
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
          <Pagination
            totalItems={products.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>

      {/* Modal Tambah Produk/Jasa */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Tambah Produk / Jasa Baru"
        subtitle="Daftarkan item ke dalam katalog harga penawaran dan faktur"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Produk / Jasa *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Jasa Pembuatan Aplikasi Web"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tipe Item</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
              >
                <option value="JASA">Jasa Layanan</option>
                <option value="PRODUK">Produk / Lisensi</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Satuan</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
              >
                <option value="paket">paket</option>
                <option value="bulan">bulan</option>
                <option value="tahun">tahun</option>
                <option value="jam">jam</option>
                <option value="hari">hari</option>
                <option value="unit">unit</option>
                <option value="pcs">pcs</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Harga Standar (IDR) *</label>
              <input
                type="number"
                required
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="Contoh: 15000000"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kode Item (Opsional)</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="Otomatis jika kosong"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Deskripsi & Ruang Lingkup</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Rincian spesifikasi..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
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
              className="px-5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Produk/Jasa */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Ubah Rincian Produk / Jasa"
        subtitle={`Edit data untuk kode: ${editFormData.code}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Produk / Jasa *</label>
            <input
              type="text"
              required
              value={editFormData.name}
              onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tipe Item</label>
              <select
                value={editFormData.type}
                onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
              >
                <option value="JASA">Jasa Layanan</option>
                <option value="PRODUK">Produk / Lisensi</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Satuan</label>
              <select
                value={editFormData.unit}
                onChange={(e) => setEditFormData({ ...editFormData, unit: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
              >
                <option value="paket">paket</option>
                <option value="bulan">bulan</option>
                <option value="tahun">tahun</option>
                <option value="jam">jam</option>
                <option value="hari">hari</option>
                <option value="unit">unit</option>
                <option value="pcs">pcs</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Harga Standar (IDR) *</label>
            <input
              type="number"
              required
              min="0"
              value={editFormData.price}
              onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Deskripsi</label>
            <textarea
              rows={3}
              value={editFormData.description}
              onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#7033F5]"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Perbarui Item'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
