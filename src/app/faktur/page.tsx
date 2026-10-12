'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Download,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';
import { generateInvoicePdf } from '@/lib/pdf-generator';

function InvoicesContent() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'all';

  const [invoices, setInvoices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState(initialFilter); // 'all', 'outstanding', 'overdue'

  // Modal Buat Faktur Manual
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createCustomerId, setCreateCustomerId] = useState('');
  const [createDueDays, setCreateDueDays] = useState(14);
  const [createItems, setCreateItems] = useState<any[]>([
    { name: '', quantity: 1, unitPrice: 0, total: 0 },
  ]);
  const [createNotes, setCreateNotes] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Modal Catat Pembayaran
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('TRANSFER_BANK');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [paySubmitting, setPaySubmitting] = useState(false);

  const fetchInvoices = async () => {
    try {
      const url = new URL('/api/invoices', window.location.origin);
      if (activeTab === 'outstanding') url.searchParams.set('filter', 'outstanding');
      else if (activeTab === 'overdue') url.searchParams.set('filter', 'overdue');
      if (search) url.searchParams.set('q', search);

      const res = await fetch(url.toString());
      const data = await res.json();
      setInvoices(data.invoices || []);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        fetch('/api/customers').then((r) => r.json()),
        fetch('/api/settings').then((r) => r.json()),
      ]);
      setCustomers(cRes.customers || []);
      setCompany(sRes.settings || {});
    } catch {}
  };

  useEffect(() => {
    fetchInvoices();
  }, [activeTab, search]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createCustomerId) {
      alert('Pilih pelanggan terlebih dahulu.');
      return;
    }
    setCreateSubmitting(true);
    try {
      const dueDate = new Date(Date.now() + createDueDays * 24 * 60 * 60 * 1000);
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: createCustomerId,
          dueDate,
          notes: createNotes,
          items: createItems.map((it) => ({
            name: it.name,
            quantity: Number(it.quantity) || 1,
            unitPrice: Number(it.unitPrice) || 0,
            discount: 0,
            total: (Number(it.quantity) || 1) * (Number(it.unitPrice) || 0),
          })),
        }),
      });

      if (res.ok) {
        setIsCreateModalOpen(false);
        setCreateCustomerId('');
        setCreateItems([{ name: '', quantity: 1, unitPrice: 0, total: 0 }]);
        setCreateNotes('');
        fetchInvoices();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal membuat faktur.');
      }
    } catch {
      alert('Terjadi kesalahan saat membuat faktur.');
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!confirm('Hapus faktur tagihan ini beserta data pembayaran terkait?')) return;
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchInvoices();
      } else {
        alert('Gagal menghapus faktur.');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus faktur.');
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchInvoices();
      } else {
        alert('Gagal mengubah status faktur.');
      }
    } catch {
      alert('Terjadi kesalahan saat memperbarui status.');
    }
  };

  const handleOpenPayment = (inv: any) => {
    setSelectedInvoice(inv);
    setPayAmount(String(inv.balanceAmount));
    setPayRef('');
    setPayNotes('');
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setPaySubmitting(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          amount: payAmount,
          paymentMethod: payMethod,
          referenceNumber: payRef,
          notes: payNotes,
        }),
      });

      if (res.ok) {
        setIsPaymentModalOpen(false);
        fetchInvoices();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal mencatat pembayaran.');
      }
    } finally {
      setPaySubmitting(false);
    }
  };

  const handleDownloadPdf = (invoice: any) => {
    const doc = generateInvoicePdf(invoice, company || {});
    doc.save(`Faktur_${invoice.invoiceNumber}.pdf`);
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'LUNAS':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">Lunas</span>;
      case 'SEBAGIAN':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">Dibayar Sebagian</span>;
      case 'JATUH_TEMPO':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700">Jatuh Tempo</span>;
      case 'TERKIRIM':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">Terkirim</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">Draf</span>;
    }
  };

  return (
    <AppShell
      title="Faktur & Piutang Usaha"
      subtitle="Manajemen faktur tagihan, penerimaan pembayaran, dan monitoring piutang jatuh tempo"
      actions={
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Faktur Baru</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Navigation Tabs (Semua, Piutang Belum Dibayar, Jatuh Tempo Terlewat) */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            Semua Faktur
          </button>
          <button
            onClick={() => setActiveTab('outstanding')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'outstanding'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Piutang Belum Dibayar</span>
          </button>
          <button
            onClick={() => setActiveTab('overdue')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'overdue'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Jatuh Tempo Terlewat</span>
          </button>
        </div>

        {/* Pencarian */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nomor faktur atau pelanggan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Tabel Faktur & Piutang */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3.5">Nomor Faktur</th>
                  <th className="px-4 py-3.5">Pelanggan</th>
                  <th className="px-4 py-3.5">Tgl Terbit / Jatuh Tempo</th>
                  <th className="px-4 py-3.5 text-right">Total Faktur</th>
                  <th className="px-4 py-3.5 text-right">Telah Dibayar</th>
                  <th className="px-4 py-3.5 text-right">Sisa Piutang</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      Memuat daftar faktur...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      Tidak ada faktur pada kategori ini.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold text-indigo-600">
                          {inv.invoiceNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">{inv.customer?.name}</p>
                        <p className="text-[11px] text-slate-500">{inv.customer?.code}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <p className="font-medium text-slate-800">{formatTanggal(inv.issueDate)}</p>
                        <p className="text-[11px] text-rose-600 font-medium">JT: {formatTanggal(inv.dueDate)}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                        {formatRupiah(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-emerald-600">
                        {formatRupiah(inv.paidAmount)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-rose-600">
                        {formatRupiah(inv.balanceAmount)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <select
                          value={inv.status}
                          onChange={(e) => handleStatusChange(inv.id, e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
                        >
                          <option value="DRAFT">Draf</option>
                          <option value="TERKIRIM">Terkirim</option>
                          <option value="SEBAGIAN">Sebagian</option>
                          <option value="LUNAS">Lunas</option>
                          <option value="JATUH_TEMPO">Jatuh Tempo</option>
                          <option value="DIBATALKAN">Dibatalkan</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Unduh PDF */}
                          <button
                            onClick={() => handleDownloadPdf(inv)}
                            className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Unduh PDF Faktur"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Tombol Catat Pembayaran */}
                          {inv.balanceAmount > 0 ? (
                            <button
                              onClick={() => handleOpenPayment(inv)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                              title="Catat Pembayaran Masuk"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>Bayar</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-bold px-2 py-0.5">
                              ✓ Lunas
                            </span>
                          )}

                          {/* Hapus Faktur */}
                          <button
                            onClick={() => handleDeleteInvoice(inv.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Hapus Faktur"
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

      {/* Modal Catat Pembayaran */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Catat Pembayaran Faktur"
        subtitle={`Faktur: ${selectedInvoice?.invoiceNumber} — ${selectedInvoice?.customer?.name}`}
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-4 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Total Tagihan:</span>
              <span className="font-semibold">{formatRupiah(selectedInvoice?.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Telah Dibayar:</span>
              <span className="font-semibold text-emerald-600">{formatRupiah(selectedInvoice?.paidAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-1.5">
              <span>Sisa Piutang Saat Ini:</span>
              <span className="text-rose-600">{formatRupiah(selectedInvoice?.balanceAmount)}</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nominal Pembayaran Diterima (IDR) *</label>
            <input
              type="number"
              required
              min="1"
              max={selectedInvoice?.balanceAmount}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value="TRANSFER_BANK">Transfer Bank</option>
                <option value="TUNAI">Tunai / Cash</option>
                <option value="QRIS">QRIS</option>
                <option value="GIRO">Bilyet Giro / Cek</option>
                <option value="KARTU_KREDIT">Kartu Kredit</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nomor Referensi / Bukti Transfer</label>
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Contoh: BCA-TRF-123456"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Pembayaran</label>
            <textarea
              rows={2}
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Contoh: Pembayaran termin 1 uang muka via rekening BCA..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={paySubmitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {paySubmitting ? 'Memproses...' : 'Simpan Pembayaran'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Buat Faktur Baru */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Buat Faktur Tagihan Baru"
        subtitle="Terbitkan tagihan pembayaran langsung ke pelanggan"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Pelanggan Tagihan *</label>
            <select
              required
              value={createCustomerId}
              onChange={(e) => setCreateCustomerId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
            >
              <option value="">-- Pilih Pelanggan --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Jatuh Tempo (Hari)</label>
              <input
                type="number"
                min="1"
                value={createDueDays}
                onChange={(e) => setCreateDueDays(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estimasi Jatuh Tempo</label>
              <div className="bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-600 font-medium">
                {new Date(Date.now() + createDueDays * 24 * 60 * 60 * 1000).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </div>
            </div>
          </div>

          {/* Item Faktur */}
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2">
            <label className="block font-semibold text-slate-700">Rincian Item Tagihan *</label>
            {createItems.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  required
                  placeholder="Nama item / deskripsi tagihan"
                  value={it.name}
                  onChange={(e) => {
                    const next = [...createItems];
                    next[idx].name = e.target.value;
                    setCreateItems(next);
                  }}
                  className="col-span-6 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Qty"
                  value={it.quantity}
                  onChange={(e) => {
                    const next = [...createItems];
                    next[idx].quantity = Number(e.target.value);
                    setCreateItems(next);
                  }}
                  className="col-span-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="Harga (IDR)"
                  value={it.unitPrice}
                  onChange={(e) => {
                    const next = [...createItems];
                    next[idx].unitPrice = Number(e.target.value);
                    setCreateItems(next);
                  }}
                  className="col-span-4 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => setCreateItems([...createItems, { name: '', quantity: 1, unitPrice: 0, total: 0 }])}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold mt-1 inline-block cursor-pointer"
            >
              + Tambah Baris Item
            </button>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Faktur</label>
            <textarea
              rows={2}
              value={createNotes}
              onChange={(e) => setCreateNotes(e.target.value)}
              placeholder="Petunjuk transfer pembayaran, nomor rekening resmi, dll..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={createSubmitting}
              className="px-5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {createSubmitting ? 'Menerbitkan...' : 'Terbitkan Faktur'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex items-center justify-center text-xs text-slate-400">
          Memuat Faktur & Piutang...
        </div>
      }
    >
      <InvoicesContent />
    </Suspense>
  );
}
