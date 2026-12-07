'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Download,
  CheckCircle,
  Receipt,
  Trash2,
  Calendar,
  Building,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';
import { generateQuotationPdf } from '@/lib/pdf-generator';

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const defaultValidUntil = () =>
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [validUntil, setValidUntil] = useState(defaultValidUntil);
  const [notes, setNotes] = useState('');
  const [discountType, setDiscountType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [discountValue, setDiscountValue] = useState(0);
  const [taxRate, setTaxRate] = useState(11);
  const [items, setItems] = useState<any[]>([
    { name: '', description: '', quantity: 1, unitPrice: 0, discount: 0, total: 0 },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const fetchQuotations = async () => {
    try {
      const url = new URL('/api/quotations', window.location.origin);
      if (statusFilter !== 'ALL') url.searchParams.set('status', statusFilter);
      if (search) url.searchParams.set('q', search);

      const res = await fetch(url.toString());
      const data = await res.json();
      setQuotations(data.quotations || []);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  const applyLeadToForm = (lead: any) => {
    setSelectedLeadId(lead.id);
    setCustomerId(lead.convertedCustomerId || '');
    const estVal = Number(lead.estimatedValue) || 0;
    setItems([
      {
        name: lead.title || '',
        description: lead.notes || '',
        quantity: 1,
        unitPrice: estVal,
        discount: 0,
        total: estVal,
      },
    ]);
    setNotes(lead.notes || '');
  };

  const fetchMetadata = async () => {
    try {
      const [cRes, lRes, pRes, sRes] = await Promise.all([
        fetch('/api/customers').then((r) => r.json()),
        fetch('/api/leads').then((r) => r.json()),
        fetch('/api/products').then((r) => r.json()),
        fetch('/api/settings').then((r) => r.json()),
      ]);
      const loadedLeads = lRes.leads || [];
      setCustomers(cRes.customers || []);
      setLeads(loadedLeads);
      setProducts(pRes.products || []);
      setCompany(sRes.settings || {});
      if (sRes.settings?.defaultTaxRate !== undefined && sRes.settings?.defaultTaxRate !== null) {
        setTaxRate(Number(sRes.settings.defaultTaxRate));
      }

      // Jika dibuka dari tombol "Buat Penawaran" di halaman Prospek (?leadId=...)
      const urlLeadId = new URLSearchParams(window.location.search).get('leadId');
      if (urlLeadId) {
        const matched = loadedLeads.find((l: any) => l.id === urlLeadId);
        if (matched) {
          applyLeadToForm(matched);
          setIsModalOpen(true);
        }
      }
    } catch {}
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchQuotations();
  }, [statusFilter, search]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  // Item helpers
  const handleAddItem = () => {
    setItems([
      ...items,
      { name: '', description: '', quantity: 1, unitPrice: 0, discount: 0, total: 0 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleProductSelect = (index: number, prodId: string) => {
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;
    const next = [...items];
    next[index] = {
      ...next[index],
      productId: prod.id,
      name: prod.name,
      description: prod.description || '',
      unitPrice: prod.price,
      total: next[index].quantity * prod.price - next[index].discount,
    };
    setItems(next);
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    const next = [...items];
    next[index][field] = val;
    const qty = Number(next[index].quantity) || 0;
    const price = Number(next[index].unitPrice) || 0;
    const disc = Number(next[index].discount) || 0;
    next[index].total = Math.max(0, qty * price - disc);
    setItems(next);
  };

  // Kalkulasi rekap lokal untuk tampilan form
  const rawSubtotal = items.reduce((sum, it) => sum + (it.total || 0), 0);
  const calcDiscount = discountType === 'PERCENT'
    ? (rawSubtotal * Number(discountValue || 0)) / 100
    : Number(discountValue || 0);
  const calcTax = ((rawSubtotal - calcDiscount) * Number(taxRate || 0)) / 100;
  const calcTotal = Math.round(rawSubtotal - calcDiscount + calcTax);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const validUntilDate = validUntil ? new Date(validUntil) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customerId || undefined,
          leadId: selectedLeadId || undefined,
          validUntil: validUntilDate,
          notes,
          discountType,
          discountValue,
          taxRate,
          items,
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setSelectedLeadId('');
        setCustomerId('');
        setValidUntil(defaultValidUntil());
        setNotes('');
        setItems([{ name: '', description: '', quantity: 1, unitPrice: 0, discount: 0, total: 0 }]);
        fetchQuotations();
        fetchMetadata();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal menerbitkan surat penawaran.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async (quotation: any) => {
    const doc = await generateQuotationPdf(quotation, company || {});
    doc.save(`Penawaran_${quotation.quotationNumber}.pdf`);
  };

  const handleConvertToInvoice = async (quotationId: string) => {
    if (!confirm('Terbitkan Faktur langsung dari Surat Penawaran ini?')) return;
    try {
      const res = await fetch(`/api/quotations/${quotationId}/convert-to-invoice`, { method: 'POST' });
      if (res.ok) {
        alert('Faktur berhasil diterbitkan!');
        fetchQuotations();
      }
    } catch {
      alert('Gagal mengonversi ke faktur.');
    }
  };

  const handleDeleteQuotation = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus surat penawaran ini?')) return;
    try {
      const res = await fetch(`/api/quotations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchQuotations();
      } else {
        alert('Gagal menghapus penawaran.');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus penawaran.');
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/quotations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchQuotations();
      } else {
        alert('Gagal mengubah status penawaran.');
      }
    } catch {
      alert('Terjadi kesalahan saat mengubah status.');
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">Draf</span>;
      case 'DIKIRIM':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">Terkirim</span>;
      case 'DISETUJUI':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">Disetujui</span>;
      case 'DITOLAK':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700">Ditolak</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <AppShell
      title="Surat Penawaran (Quotations)"
      subtitle="Penerbitan proposal harga, negosiasi, dan konversi ke faktur penjualan"
      actions={
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Surat Penawaran</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nomor penawaran atau pelanggan..."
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
              <option value="DRAFT">Draf</option>
              <option value="DIKIRIM">Terkirim</option>
              <option value="DISETUJUI">Disetujui</option>
              <option value="DITOLAK">Ditolak</option>
            </select>
          </div>
        </div>

        {/* Tabel Penawaran */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3.5">No. Penawaran</th>
                  <th className="px-4 py-3.5">Pelanggan</th>
                  <th className="px-4 py-3.5">Tanggal Terbit</th>
                  <th className="px-4 py-3.5">Masa Berlaku</th>
                  <th className="px-4 py-3.5">Total Penawaran</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400">
                      Memuat daftar surat penawaran...
                    </td>
                  </tr>
                ) : quotations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      Belum ada surat penawaran yang dibuat.
                    </td>
                  </tr>
                ) : (
                  quotations
                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                    .map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold text-indigo-600">
                          {q.quotationNumber}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Oleh: {q.createdBy?.name}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">{q.customer?.name}</p>
                        <p className="text-[11px] text-slate-500">{q.customer?.code}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatTanggal(q.date)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatTanggal(q.validUntil)}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {formatRupiah(q.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={q.status}
                          onChange={(e) => handleStatusChange(q.id, e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
                        >
                          <option value="DRAFT">Draf</option>
                          <option value="DIKIRIM">Terkirim</option>
                          <option value="DISETUJUI">Disetujui</option>
                          <option value="DITOLAK">Ditolak</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Unduh PDF */}
                          <button
                            onClick={() => handleDownloadPdf(q)}
                            className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Unduh PDF Surat Penawaran (A4)"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Tombol Terbitkan Faktur */}
                          <button
                            onClick={() => handleConvertToInvoice(q.id)}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                            title="Konversi ke Faktur"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Jadikan Faktur</span>
                          </button>

                          {/* Hapus Penawaran */}
                          <button
                            onClick={() => handleDeleteQuotation(q.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Hapus Penawaran"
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
            totalItems={quotations.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>

      {/* Modal Buat Penawaran Baru */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Buat Surat Penawaran Harga Baru"
        subtitle="Rancang rincian produk, harga, diskon, dan PPN"
        maxWidth="4xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Sinkronisasi dari Prospek (Opsional) */}
          <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200/70 space-y-2">
            <label className="block font-bold text-slate-800">
              Ambil Data dari Prospek (Opsional — Tersinkron Otomatis)
            </label>
            <select
              value={selectedLeadId}
              onChange={(e) => {
                const lid = e.target.value;
                if (!lid) {
                  setSelectedLeadId('');
                  return;
                }
                const found = leads.find((l) => l.id === lid);
                if (found) applyLeadToForm(found);
              }}
              className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#7033F5]"
            >
              <option value="">-- Tidak menggunakan Prospek (pilih Pelanggan manual) --</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} — {l.company || l.contactName} ({formatRupiah(l.estimatedValue)})
                  {l.convertedCustomerId ? ' [Sudah Pelanggan]' : ' [Otomatis Konversi]'}
                </option>
              ))}
            </select>
            {selectedLeadId && !customerId && (
              <p className="text-[11px] text-[#7033F5] font-medium">
                Prospek ini akan otomatis dikonversi menjadi Pelanggan aktif dan disinkronkan saat penawaran diterbitkan.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Pelanggan Tujuan {selectedLeadId ? '(Otomatis dari Prospek)' : '*'}
              </label>
              <select
                required={!selectedLeadId}
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value="">
                  {selectedLeadId ? '-- Otomatis dibuat dari data Prospek --' : '-- Pilih Pelanggan --'}
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Masa Berlaku Penawaran *</label>
              <input
                type="date"
                required
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Tabel Baris Item Penawaran */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Rincian Item Produk & Jasa
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Tambah Baris</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[10px]">
                    <th className="px-3 py-2">Pilih Master / Nama Item</th>
                    <th className="px-2 py-2 w-20 text-right">Qty</th>
                    <th className="px-3 py-2 w-32 text-right">Harga Satuan</th>
                    <th className="px-3 py-2 w-28 text-right">Diskon (IDR)</th>
                    <th className="px-3 py-2 w-32 text-right">Subtotal</th>
                    <th className="px-2 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it, idx) => (
                    <tr key={idx} className="bg-white">
                      <td className="p-2 space-y-1">
                        <select
                          onChange={(e) => handleProductSelect(idx, e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-slate-700 focus:outline-none"
                        >
                          <option value="">-- Pilih dari Katalog Produk / Jasa --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              [{p.code}] {p.name} - {formatRupiah(p.price)}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          required
                          placeholder="Nama item / deskripsi layanan..."
                          value={it.name}
                          onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="1"
                          required
                          value={it.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-right focus:outline-none"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="0"
                          required
                          value={it.unitPrice}
                          onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-right focus:outline-none"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="0"
                          value={it.discount}
                          onChange={(e) => handleItemChange(idx, 'discount', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-right focus:outline-none"
                        />
                      </td>
                      <td className="p-2 text-right font-bold text-slate-800">
                        {formatRupiah(it.total)}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Rekapitulasi Finansial Bawah */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Catatan Tambahan</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan penawaran, garansi, atau ruang lingkup pekerjaan..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Subtotal Item:</span>
                <span className="font-semibold">{formatRupiah(rawSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Diskon Global (IDR):</span>
                <input
                  type="number"
                  min="0"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Number(e.target.value))}
                  className="w-24 bg-white border border-slate-200 rounded px-2 py-0.5 text-right text-xs"
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>PPN (%):</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-16 bg-white border border-slate-200 rounded px-2 py-0.5 text-right text-xs font-semibold text-slate-900"
                  />
                  <span className="text-slate-500 min-w-[88px] text-right">{formatRupiah(Math.round(calcTax))}</span>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold text-slate-900">
                <span>Total Akhir:</span>
                <span className="text-indigo-600">{formatRupiah(calcTotal)}</span>
              </div>
            </div>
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
              {submitting ? 'Menerbitkan...' : 'Terbitkan Surat Penawaran'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
