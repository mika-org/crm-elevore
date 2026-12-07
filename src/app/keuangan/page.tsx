'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import {
  Wallet,
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  Repeat,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  CreditCard,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';
import { RECURRING_INTERVAL_LABELS } from '@/lib/financial';

const INCOME_CATEGORIES = [
  'Penjualan & Layanan',
  'Pembayaran Proyek',
  'Pendapatan Langganan',
  'Investasi / Modal',
  'Lainnya',
];

const EXPENSE_CATEGORIES = [
  'Operasional Kantor',
  'Gaji & SDM',
  'Server, Domain & Cloud',
  'Sewa & Utilitas',
  'Marketing & Iklan',
  'Software & Langganan',
  'Pajak & Legal',
  'Lainnya',
];

const PAYMENT_METHODS = [
  { value: 'TRANSFER_BANK', label: 'Transfer Bank' },
  { value: 'TUNAI', label: 'Tunai / Cash' },
  { value: 'QRIS', label: 'QRIS' },
  { value: 'KARTU_KREDIT', label: 'Kartu Kredit' },
  { value: 'GIRO', label: 'Giro / Cek' },
  { value: 'LAINNYA', label: 'Lainnya' },
];

export default function KeuanganPage() {
  const [cashflows, setCashflows] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalPemasukan: 0,
    totalPengeluaran: 0,
    saldoBersih: 0,
    belumBayarPengeluaran: 0,
    belumBayarPemasukan: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'PEMASUKAN' | 'PENGELUARAN' | 'unpaid' | 'recurring'>('all');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [generatingRecurring, setGeneratingRecurring] = useState(false);
  const [detailItem, setDetailItem] = useState<any>(null);

  // Modal Tambah / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [type, setType] = useState<'PEMASUKAN' | 'PENGELUARAN'>('PENGELUARAN');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Operasional Kantor');
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<'BELUM_BAYAR' | 'SEBAGIAN' | 'SUDAH_BAYAR'>('BELUM_BAYAR');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('TRANSFER_BANK');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState('MONTHLY');
  const [billingDay, setBillingDay] = useState('');
  const [nextBillingDate, setNextBillingDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal Catat Pembayaran Sebagian / Pelunasan (Khusus Pemasukan)
  const [paymentModalItem, setPaymentModalItem] = useState<any>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState('TRANSFER_BANK');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const fetchCashflows = async () => {
    try {
      const url = new URL('/api/cashflows', window.location.origin);
      if (activeTab === 'PEMASUKAN' || activeTab === 'PENGELUARAN') {
        url.searchParams.set('type', activeTab);
      } else if (activeTab === 'unpaid') {
        url.searchParams.set('status', 'UNPAID');
      } else if (activeTab === 'recurring') {
        url.searchParams.set('recurring', 'true');
      }
      if (search) url.searchParams.set('q', search);

      const res = await fetch(url.toString());
      const data = await res.json();
      setCashflows(data.cashflows || []);
      if (data.summary) setSummary(data.summary);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchCashflows();
  }, [activeTab, search]);

  const openCreateModal = (defaultType: 'PEMASUKAN' | 'PENGELUARAN' = 'PENGELUARAN') => {
    setEditingItem(null);
    setType(defaultType);
    setTitle('');
    setCategory(defaultType === 'PEMASUKAN' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setAmount('');
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setStatus('BELUM_BAYAR');
    setPaidAmount('');
    setPaymentMethod('TRANSFER_BANK');
    setReferenceNumber('');
    setNotes('');
    setIsRecurring(false);
    setRecurringInterval('MONTHLY');
    setBillingDay('');
    setNextBillingDate('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setType(item.type);
    setTitle(item.title || '');
    setCategory(item.category || 'Operasional Kantor');
    setAmount(String(item.amount || ''));
    setTransactionDate(item.transactionDate ? new Date(item.transactionDate).toISOString().slice(0, 10) : '');
    setStatus(item.status || 'BELUM_BAYAR');
    setPaidAmount(item.paidAmount ? String(item.paidAmount) : '');
    setPaymentMethod(item.paymentMethod || 'TRANSFER_BANK');
    setReferenceNumber(item.referenceNumber || '');
    setNotes(item.notes || '');
    setIsRecurring(Boolean(item.isRecurring));
    setRecurringInterval(item.recurringInterval && item.recurringInterval !== 'NONE' ? item.recurringInterval : 'MONTHLY');
    setBillingDay(item.billingDay ? String(item.billingDay) : '');
    setNextBillingDate(item.nextBillingDate ? new Date(item.nextBillingDate).toISOString().slice(0, 10) : '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: any = {
        type,
        title,
        category,
        amount: Number(amount),
        transactionDate,
        status: type === 'PEMASUKAN' ? status : status === 'SEBAGIAN' ? 'BELUM_BAYAR' : status,
        paymentMethod,
        referenceNumber,
        notes,
        isRecurring,
        recurringInterval: isRecurring ? recurringInterval : 'NONE',
        billingDay: isRecurring && billingDay ? Number(billingDay) : null,
        nextBillingDate: isRecurring && nextBillingDate ? nextBillingDate : undefined,
      };
      if (type === 'PEMASUKAN' && status === 'SEBAGIAN') {
        payload.paidAmount = Number(paidAmount);
      }

      const url = editingItem ? `/api/cashflows/${editingItem.id}` : '/api/cashflows';
      const method = editingItem ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchCashflows();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal menyimpan transaksi.');
      }
    } catch {
      alert('Terjadi kesalahan saat menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const openPaymentModal = (item: any) => {
    const remaining = Math.max(0, Number(item.balanceAmount ?? item.amount) || 0);
    setPaymentModalItem(item);
    setPayAmount(remaining > 0 ? String(Math.round(remaining)) : '');
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayMethod(item.paymentMethod || 'TRANSFER_BANK');
    setPayRef('');
    setPayNotes('');
  };

  const handleSubmitPartialPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalItem) return;
    setSubmittingPayment(true);
    try {
      const res = await fetch(`/api/cashflows/${paymentModalItem.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(payAmount),
          paymentDate: payDate,
          paymentMethod: payMethod,
          referenceNumber: payRef,
          notes: payNotes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPaymentModalItem(null);
        if (detailItem?.id === paymentModalItem.id && data.cashflow) {
          setDetailItem({ ...data.cashflow, source: 'CASHFLOW' });
        }
        fetchCashflows();
      } else {
        alert(data.error || 'Gagal mencatat pembayaran.');
      }
    } catch {
      alert('Terjadi kesalahan saat mencatat pembayaran.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleToggleStatus = async (item: any) => {
    const nextStatus = item.status === 'BELUM_BAYAR' ? 'SUDAH_BAYAR' : 'BELUM_BAYAR';
    try {
      const res = await fetch(`/api/cashflows/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        fetchCashflows();
      } else {
        alert('Gagal mengubah status pembayaran.');
      }
    } catch {
      alert('Terjadi kesalahan saat mengubah status.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus catatan transaksi kas ini?')) return;
    try {
      const res = await fetch(`/api/cashflows/${id}`, { method: 'DELETE' });
      if (res.ok) fetchCashflows();
      else alert('Gagal menghapus transaksi.');
    } catch {
      alert('Terjadi kesalahan saat menghapus transaksi.');
    }
  };

  const handleGenerateRecurring = async (cashflowId?: string) => {
    const msg = cashflowId
      ? 'Terbitkan transaksi siklus berikutnya sekarang (status Belum Bayar)?'
      : 'Terbitkan semua transaksi berulang yang sudah memasuki jadwal?';
    if (!confirm(msg)) return;

    setGeneratingRecurring(true);
    try {
      const res = await fetch('/api/cashflows/generate-recurring', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cashflowId ? { cashflowId } : {}),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.generatedCount > 0) {
          alert(`Berhasil menerbitkan ${data.generatedCount} transaksi berulang baru!`);
          fetchCashflows();
        } else {
          alert(data.message || 'Belum ada transaksi berulang yang jatuh tempo saat ini.');
        }
      } else {
        alert(data.error || 'Gagal menerbitkan transaksi berulang.');
      }
    } catch {
      alert('Terjadi kesalahan saat menerbitkan transaksi berulang.');
    } finally {
      setGeneratingRecurring(false);
    }
  };

  const categories = type === 'PEMASUKAN' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <AppShell
      title="Kas & Keuangan Perusahaan"
      subtitle="Catat pemasukan, pengeluaran operasional, tagihan berulang (recurring), dan status pembayaran"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => openCreateModal('PEMASUKAN')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Pemasukan</span>
          </button>
          <button
            onClick={() => openCreateModal('PENGELUARAN')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Pengeluaran</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Ringkasan KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pemasukan (Lunas)</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="text-lg font-extrabold text-emerald-600 mt-2">{formatRupiah(summary.totalPemasukan)}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Belum diterima: {formatRupiah(summary.belumBayarPemasukan)}
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pengeluaran (Lunas)</span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>
            <p className="text-lg font-extrabold text-rose-600 mt-2">{formatRupiah(summary.totalPengeluaran)}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Belum dibayar: {formatRupiah(summary.belumBayarPengeluaran)}
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Arus Kas Bersih</span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#7033F5] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className={`text-lg font-extrabold mt-2 ${summary.saldoBersih >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              {formatRupiah(summary.saldoBersih)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Pemasukan - Pengeluaran lunas</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Kewajiban Belum Bayar</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-lg font-extrabold text-amber-600 mt-2">
              {formatRupiah(summary.belumBayarPengeluaran)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Pengeluaran menunggu pembayaran</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'Semua Transaksi', activeClass: 'bg-slate-900 text-white' },
            { id: 'PEMASUKAN', label: 'Pemasukan', activeClass: 'bg-emerald-600 text-white' },
            { id: 'PENGELUARAN', label: 'Pengeluaran', activeClass: 'bg-rose-600 text-white' },
            { id: 'unpaid', label: 'Belum Lunas', activeClass: 'bg-amber-600 text-white' },
            { id: 'recurring', label: 'Berulang (Recurring)', activeClass: 'bg-[#7033F5] text-white' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? `${tab.activeClass} shadow-xs`
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {activeTab === 'recurring' && (
            <button
              type="button"
              disabled={generatingRecurring}
              onClick={() => handleGenerateRecurring()}
              className="ml-auto px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${generatingRecurring ? 'animate-spin' : ''}`} />
              <span>{generatingRecurring ? 'Memproses...' : 'Terbitkan Jadwal Jatuh Tempo'}</span>
            </button>
          )}
        </div>

        {/* Pencarian */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kode, judul, kategori, atau referensi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Tabel Transaksi Kas */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3.5">Kode & Siklus</th>
                  <th className="px-4 py-3.5">Jenis</th>
                  <th className="px-4 py-3.5">Judul & Kategori</th>
                  <th className="px-4 py-3.5">Metode & Pencatat</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5 text-right">Nominal</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      Memuat catatan kas & keuangan...
                    </td>
                  </tr>
                ) : cashflows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      Belum ada transaksi kas pada kategori ini.
                    </td>
                  </tr>
                ) : (
                  cashflows
                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                    .map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold text-indigo-600 block">
                          {item.code}
                        </span>
                        {item.source === 'INVOICE_PAYMENT' && (
                          <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                            Dari Faktur
                          </span>
                        )}
                        {item.isRecurring && (
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-[#7033F5] text-[10px] font-bold">
                            <Repeat className="w-2.5 h-2.5" />
                            <span>
                              {RECURRING_INTERVAL_LABELS[item.recurringInterval] || 'Berulang'}
                              {item.billingDay ? ` · Tgl ${item.billingDay}` : ''}
                            </span>
                          </div>
                        )}
                        {item.isRecurring && item.nextBillingDate && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Berikutnya: {formatTanggal(item.nextBillingDate)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {item.type === 'PEMASUKAN' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <TrendingUp className="w-3 h-3" />
                            Pemasukan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">
                            <TrendingDown className="w-3 h-3" />
                            Pengeluaran
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-bold text-slate-900 group-hover:text-[#7033F5] transition-colors">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.category}
                            {item.referenceNumber ? ` · Ref: ${item.referenceNumber}` : ''}
                          </p>
                          {item.notes && (
                            <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5 max-w-xs">
                              {item.notes}
                            </p>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          {(item.paymentMethod || 'TRANSFER_BANK').replace(/_/g, ' ')}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Oleh: {item.createdBy?.name || 'Sistem'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <p className="font-medium text-slate-800">{formatTanggal(item.transactionDate)}</p>
                        {item.paidAt && (
                          <p className="text-[10px] text-emerald-600 font-medium">
                            Dibayar: {formatTanggal(item.paidAt)}
                          </p>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-extrabold ${
                          item.type === 'PEMASUKAN' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        <div>
                          {item.type === 'PEMASUKAN' ? '+' : '-'} {formatRupiah(item.amount)}
                        </div>
                        {item.type === 'PEMASUKAN' && item.status === 'SEBAGIAN' && (
                          <div className="mt-1 space-y-1">
                            <p className="text-[10px] font-semibold text-sky-600">
                              Diterima: {formatRupiah(item.paidAmount || 0)}
                            </p>
                            <p className="text-[10px] font-medium text-amber-600">
                              Sisa: {formatRupiah(item.balanceAmount || 0)}
                            </p>
                            <div className="w-24 ml-auto h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-sky-500 rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round(((item.paidAmount || 0) / Math.max(1, item.amount)) * 100)
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {item.source === 'INVOICE_PAYMENT' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Sudah Bayar</span>
                          </span>
                        ) : item.status === 'SUDAH_BAYAR' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            title="Klik untuk ubah kembali ke Belum Bayar"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Sudah Bayar</span>
                          </button>
                        ) : item.status === 'SEBAGIAN' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[10px] font-bold">
                            <CreditCard className="w-3 h-3" />
                            <span>Sebagian</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">
                            <Clock className="w-3 h-3" />
                            <span>Belum Bayar</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="p-1.5 text-slate-500 hover:text-[#7033F5] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                            title="Lihat Detail Transaksi"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {item.source === 'INVOICE_PAYMENT' ? (
                            <span className="text-[10px] font-medium text-slate-400 italic pl-1">
                              Dari Faktur
                            </span>
                          ) : (
                            <>
                              {item.type === 'PEMASUKAN' && (item.status === 'BELUM_BAYAR' || item.status === 'SEBAGIAN') && (
                                <button
                                  type="button"
                                  onClick={() => openPaymentModal(item)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                                  title="Catat pembayaran sebagian atau pelunasan"
                                >
                                  <CreditCard className="w-3 h-3" />
                                  <span>{item.status === 'SEBAGIAN' ? 'Lunasi / Cicil' : 'Bayar'}</span>
                                </button>
                              )}

                              {item.type === 'PENGELUARAN' && item.status === 'BELUM_BAYAR' && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(item)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                                  title="Ubah status menjadi Sudah Bayar"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Bayar</span>
                                </button>
                              )}

                              {item.isRecurring && (
                                <button
                                  type="button"
                                  disabled={generatingRecurring}
                                  onClick={() => handleGenerateRecurring(item.id)}
                                  className="p-1.5 text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                  title="Terbitkan Siklus Berikutnya Sekarang"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Transaksi"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                title="Hapus Transaksi"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={cashflows.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>

      {/* Modal Detail Transaksi Kas */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title="Detail Transaksi Kas & Keuangan"
        subtitle={detailItem ? `Kode: ${detailItem.code}` : ''}
      >
        {detailItem && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-slate-500 font-semibold uppercase">
                  {detailItem.type === 'PEMASUKAN' ? 'Pemasukan' : 'Pengeluaran'}
                  {detailItem.source === 'INVOICE_PAYMENT' ? ' · Dari Faktur' : ''}
                </p>
                <p
                  className={`text-xl font-extrabold mt-0.5 ${
                    detailItem.type === 'PEMASUKAN' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {detailItem.type === 'PEMASUKAN' ? '+' : '-'} {formatRupiah(detailItem.amount)}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                  detailItem.status === 'SUDAH_BAYAR'
                    ? 'bg-emerald-100 text-emerald-700'
                    : detailItem.status === 'SEBAGIAN'
                      ? 'bg-sky-100 text-sky-700'
                      : 'bg-amber-100 text-amber-700'
                }`}
              >
                {detailItem.status === 'SUDAH_BAYAR'
                  ? 'Sudah Bayar'
                  : detailItem.status === 'SEBAGIAN'
                    ? 'Dibayar Sebagian'
                    : 'Belum Bayar'}
              </span>
            </div>

            {detailItem.type === 'PEMASUKAN' && detailItem.source !== 'INVOICE_PAYMENT' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                  <p className="text-[10px] text-emerald-700 font-semibold uppercase">Sudah Diterima</p>
                  <p className="text-sm font-extrabold text-emerald-700 mt-0.5">
                    {formatRupiah(detailItem.paidAmount || 0)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70">
                  <p className="text-[10px] text-amber-700 font-semibold uppercase">Sisa Belum Diterima</p>
                  <p className="text-sm font-extrabold text-amber-700 mt-0.5">
                    {formatRupiah(detailItem.balanceAmount ?? (detailItem.status === 'SUDAH_BAYAR' ? 0 : detailItem.amount))}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Judul Transaksi</p>
                <p className="font-bold text-slate-900 mt-0.5">{detailItem.title}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Kategori</p>
                <p className="font-bold text-slate-900 mt-0.5">{detailItem.category}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Tanggal Transaksi</p>
                <p className="font-semibold text-slate-800 mt-0.5">{formatTanggal(detailItem.transactionDate)}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Tanggal Dibayar</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {detailItem.paidAt ? formatTanggal(detailItem.paidAt, true) : '-'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Metode Pembayaran</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {(detailItem.paymentMethod || 'TRANSFER_BANK').replace(/_/g, ' ')}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">No. Referensi</p>
                <p className="font-mono font-semibold text-slate-800 mt-0.5">
                  {detailItem.referenceNumber || '-'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Dicatat Oleh</p>
                <p className="font-semibold text-slate-800 mt-0.5">{detailItem.createdBy?.name || 'Sistem'}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Siklus Berulang</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {detailItem.isRecurring
                    ? `${RECURRING_INTERVAL_LABELS[detailItem.recurringInterval] || 'Berulang'}${
                        detailItem.billingDay ? ` (Tgl ${detailItem.billingDay})` : ''
                      }`
                    : 'Sekali Bayar'}
                </p>
                {detailItem.isRecurring && detailItem.nextBillingDate && (
                  <p className="text-[10px] text-[#7033F5] font-medium mt-0.5">
                    Jadwal berikutnya: {formatTanggal(detailItem.nextBillingDate)}
                  </p>
                )}
              </div>
            </div>

            {detailItem.notes && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-[10px] text-slate-400 font-semibold uppercase mb-1">Catatan</p>
                <p className="text-slate-700 whitespace-pre-wrap">{detailItem.notes}</p>
              </div>
            )}

            {detailItem.type === 'PEMASUKAN' &&
              Array.isArray(detailItem.installments) &&
              detailItem.installments.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Riwayat Pembayaran Sebagian ({detailItem.installments.length})
                  </p>
                  <div className="divide-y divide-slate-200/70">
                    {detailItem.installments.map((inst: any) => (
                      <div key={inst.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-800">
                            {formatTanggal(inst.paymentDate)}
                            <span className="ml-1.5 text-[10px] font-semibold text-slate-500">
                              · {(inst.paymentMethod || 'TRANSFER_BANK').replace(/_/g, ' ')}
                            </span>
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {inst.referenceNumber ? `Ref: ${inst.referenceNumber} · ` : ''}
                            Oleh: {inst.createdBy?.name || 'Sistem'}
                            {inst.notes ? ` — ${inst.notes}` : ''}
                          </p>
                        </div>
                        <span className="font-extrabold text-emerald-600 shrink-0">
                          + {formatRupiah(inst.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
              {detailItem.source !== 'INVOICE_PAYMENT' &&
                detailItem.type === 'PEMASUKAN' &&
                (detailItem.status === 'BELUM_BAYAR' || detailItem.status === 'SEBAGIAN') && (
                  <button
                    type="button"
                    onClick={() => openPaymentModal(detailItem)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl cursor-pointer"
                  >
                    Catat Pembayaran / Cicilan
                  </button>
                )}
              {detailItem.source !== 'INVOICE_PAYMENT' &&
                detailItem.type === 'PENGELUARAN' &&
                detailItem.status === 'BELUM_BAYAR' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleStatus(detailItem);
                      setDetailItem(null);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl cursor-pointer"
                  >
                    Tandai Sudah Bayar
                  </button>
                )}
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Tambah / Edit Transaksi Kas */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Transaksi Kas' : 'Catat Pemasukan / Pengeluaran'}
        subtitle={
          editingItem
            ? `Kode: ${editingItem.code}`
            : 'Tambahkan catatan arus kas perusahaan beserta jadwal berulang jika diperlukan'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Pilihan Jenis Transaksi */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setType('PEMASUKAN');
                if (!INCOME_CATEGORIES.includes(category)) setCategory(INCOME_CATEGORIES[0]);
              }}
              className={`py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                type === 'PEMASUKAN'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Pemasukan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setType('PENGELUARAN');
                if (!EXPENSE_CATEGORIES.includes(category)) setCategory(EXPENSE_CATEGORIES[0]);
                if (status === 'SEBAGIAN') {
                  setStatus('BELUM_BAYAR');
                  setPaidAmount('');
                }
              }}
              className={`py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                type === 'PENGELUARAN'
                  ? 'bg-rose-50 border-rose-500 text-rose-700 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <TrendingDown className="w-4 h-4" />
              <span>Pengeluaran</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Judul / Deskripsi Transaksi *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'PEMASUKAN' ? 'Contoh: Pendapatan Retainer Bulanan' : 'Contoh: Sewa Server Cloud VPS'}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nominal (IDR) *</label>
              <input
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Contoh: 2500000"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tanggal Transaksi *</label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Pembayaran</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'BELUM_BAYAR' | 'SEBAGIAN' | 'SUDAH_BAYAR')}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                <option value="BELUM_BAYAR">Belum Bayar</option>
                {type === 'PEMASUKAN' && <option value="SEBAGIAN">Dibayar Sebagian</option>}
                <option value="SUDAH_BAYAR">Sudah Bayar (Lunas)</option>
              </select>
            </div>
          </div>

          {type === 'PEMASUKAN' && status === 'SEBAGIAN' && (
            <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block font-semibold text-sky-900 mb-1">
                    Nominal Sudah Diterima (IDR) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={Math.max(1, Number(amount) - 1)}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    placeholder="Contoh: 1000000"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-sky-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Sisa Belum Diterima</p>
                  <p className="text-sm font-extrabold text-amber-600 mt-0.5">
                    {formatRupiah(Math.max(0, (Number(amount) || 0) - (Number(paidAmount) || 0)))}
                  </p>
                </div>
              </div>
              <p className="text-[10px] text-sky-700">
                Pembayaran sisa dapat dicatat secara bertahap melalui tombol &quot;Lunasi / Cicil&quot; pada daftar transaksi.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nomor Referensi / Bukti</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Opsional (mis. TRF-BCA-001)"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Pengaturan Recurring */}
          <div className="border border-purple-200/80 rounded-xl p-3.5 bg-purple-50/40 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 rounded accent-[#7033F5]"
              />
              <Repeat className="w-3.5 h-3.5 text-[#7033F5]" />
              <span className="font-bold text-slate-800">
                {type === 'PEMASUKAN'
                  ? 'Aktifkan Pemasukan Berulang (Recurring)'
                  : 'Aktifkan Pengeluaran Berulang (Recurring)'}
              </span>
            </label>
            {type === 'PEMASUKAN' && (
              <p className="text-[10px] text-slate-500">
                Cocok untuk pemasukan rutin seperti retainer bulanan, langganan, atau maintenance klien.
              </p>
            )}

            {isRecurring && (
              <div className={`grid grid-cols-1 ${editingItem ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3 pt-1`}>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Siklus Berulang</label>
                  <select
                    value={recurringInterval}
                    onChange={(e) => setRecurringInterval(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7033F5]"
                  >
                    <option value="MONTHLY">Bulanan (1 Bln)</option>
                    <option value="QUARTERLY">Triwulan (3 Bln)</option>
                    <option value="SEMI_ANNUAL">Semester (6 Bln)</option>
                    <option value="ANNUAL">Tahunan (12 Bln)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Tagih (1–31)</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={billingDay}
                    onChange={(e) => setBillingDay(e.target.value)}
                    placeholder="Opsional (mis. 1 atau 25)"
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#7033F5]"
                  />
                </div>
                {editingItem && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jadwal Berikutnya</label>
                    <input
                      type="date"
                      value={nextBillingDate}
                      onChange={(e) => setNextBillingDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#7033F5]"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan..."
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
              className="px-5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Catat Pembayaran Sebagian / Pelunasan (Khusus Pemasukan) */}
      <Modal
        isOpen={Boolean(paymentModalItem)}
        onClose={() => setPaymentModalItem(null)}
        title="Catat Pembayaran Pemasukan"
        subtitle={
          paymentModalItem
            ? `${paymentModalItem.code} · ${paymentModalItem.title}`
            : ''
        }
      >
        {paymentModalItem && (
          <form onSubmit={handleSubmitPartialPayment} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Total Tagihan</p>
                <p className="font-extrabold text-slate-900 mt-0.5">
                  {formatRupiah(paymentModalItem.amount)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-emerald-600 font-semibold uppercase">Sudah Diterima</p>
                <p className="font-extrabold text-emerald-600 mt-0.5">
                  {formatRupiah(paymentModalItem.paidAmount || 0)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-amber-600 font-semibold uppercase">Sisa Tagihan</p>
                <p className="font-extrabold text-amber-600 mt-0.5">
                  {formatRupiah(
                    paymentModalItem.balanceAmount ??
                      Math.max(0, paymentModalItem.amount - (paymentModalItem.paidAmount || 0))
                  )}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">Nominal Pembayaran (IDR) *</label>
                <div className="flex items-center gap-1">
                  {[
                    { label: '25%', ratio: 0.25 },
                    { label: '50%', ratio: 0.5 },
                    { label: 'Lunasi 100%', ratio: 1 },
                  ].map((opt) => {
                    const rem = Math.max(
                      0,
                      paymentModalItem.balanceAmount ??
                        paymentModalItem.amount - (paymentModalItem.paidAmount || 0)
                    );
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setPayAmount(String(Math.max(1, Math.round(rem * opt.ratio))))}
                        className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[10px] font-semibold text-slate-600 transition-colors cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <input
                type="number"
                required
                min="1"
                max={Math.max(
                  1,
                  Math.round(
                    paymentModalItem.balanceAmount ??
                      paymentModalItem.amount - (paymentModalItem.paidAmount || 0)
                  )
                )}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Pembayaran *</label>
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. Referensi / Bukti</label>
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Opsional (mis. TRF-DP-01)"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
              <textarea
                rows={2}
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Contoh: Pembayaran termin 1 / DP 50%"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalItem(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingPayment}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {submittingPayment ? 'Menyimpan...' : 'Simpan Pembayaran'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppShell>
  );
}
