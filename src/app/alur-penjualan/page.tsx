'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import {
  GitBranch,
  Plus,
  DollarSign,
  Calendar,
  Building,
  CheckCircle2,
  XCircle,
  ChevronRight,
  TrendingUp,
  Edit2,
  Trash2,
  GripVertical,
} from 'lucide-react';
import { formatRupiah, formatTanggal } from '@/lib/formatters';

const STAGES = [
  { id: 'PROSPEK', label: 'Prospek', color: 'border-slate-300 bg-slate-50/50' },
  { id: 'PENDEKATAN', label: 'Pendekatan', color: 'border-blue-300 bg-blue-50/30' },
  { id: 'PROPOSAL', label: 'Proposal', color: 'border-indigo-300 bg-indigo-50/30' },
  { id: 'NEGOSIASI', label: 'Negosiasi', color: 'border-amber-300 bg-amber-50/30' },
  { id: 'MENANG', label: 'Menang', color: 'border-emerald-300 bg-emerald-50/30' },
  { id: 'KALAH', label: 'Kalah', color: 'border-rose-300 bg-rose-50/30' },
];

export default function PipelinePage() {
  const [pipelineData, setPipelineData] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedDeal, setDraggedDeal] = useState<{ id: string; stage: string } | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  // Modal State Tambah
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    customerId: '',
    value: '',
    stage: 'PROSPEK',
    probability: 20,
    closeDate: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Modal State Edit
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({
    title: '',
    value: '',
    stage: 'PROSPEK',
    probability: 20,
    closeDate: '',
    notes: '',
  });
  const [editSubmitting, setEditSubmitting] = useState(false);

  const fetchDeals = async () => {
    try {
      const res = await fetch('/api/deals');
      const data = await res.json();
      setPipelineData(data.pipelineData || []);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/customers');
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch {}
  };

  useEffect(() => {
    fetchDeals();
    fetchCustomers();
  }, []);

  const handleStageChange = async (dealId: string, newStage: string) => {
    const previousData = pipelineData;

    // Optimistic UI update agar drag & drop terasa instan
    setPipelineData((prev) => {
      let movedDeal: any = null;
      const withoutDeal = prev.map((group) => {
        const found = group.deals.find((d: any) => d.id === dealId);
        if (found) movedDeal = { ...found, stage: newStage };
        const remaining = group.deals.filter((d: any) => d.id !== dealId);
        return {
          ...group,
          deals: remaining,
          count: remaining.length,
          totalValue: remaining.reduce((sum: number, d: any) => sum + (Number(d.value) || 0), 0),
        };
      });

      if (!movedDeal) return prev;

      const hasTargetGroup = withoutDeal.some((g) => g.stage === newStage);
      if (!hasTargetGroup) {
        return [
          ...withoutDeal,
          {
            stage: newStage,
            deals: [movedDeal],
            count: 1,
            totalValue: Number(movedDeal.value) || 0,
          },
        ];
      }

      return withoutDeal.map((group) => {
        if (group.stage !== newStage) return group;
        const nextDeals = [movedDeal, ...group.deals];
        return {
          ...group,
          deals: nextDeals,
          count: nextDeals.length,
          totalValue: nextDeals.reduce((sum: number, d: any) => sum + (Number(d.value) || 0), 0),
        };
      });
    });

    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: newStage }),
      });
      if (!res.ok) throw new Error('Failed');
      fetchDeals();
    } catch {
      setPipelineData(previousData);
      alert('Gagal memindahkan peluang.');
    }
  };

  const handleOpenEdit = (deal: any) => {
    setEditingId(deal.id);
    setEditFormData({
      title: deal.title || '',
      value: String(deal.value || 0),
      stage: deal.stage || 'PROSPEK',
      probability: deal.probability || 20,
      closeDate: deal.closeDate ? deal.closeDate.slice(0, 10) : '',
      notes: deal.notes || '',
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setEditSubmitting(true);
    try {
      const res = await fetch(`/api/deals/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData),
      });

      if (res.ok) {
        setIsEditModalOpen(false);
        setEditingId(null);
        fetchDeals();
      } else {
        alert('Gagal memperbarui data peluang.');
      }
    } catch {
      alert('Terjadi kesalahan saat memperbarui peluang.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus peluang ini?')) return;
    try {
      const res = await fetch(`/api/deals/${dealId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchDeals();
      } else {
        alert('Gagal menghapus peluang.');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsModalOpen(false);
        setFormData({
          title: '',
          customerId: '',
          value: '',
          stage: 'PROSPEK',
          probability: 20,
          closeDate: '',
          notes: '',
        });
        fetchDeals();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Alur Penjualan (Sales Pipeline)"
      subtitle="Papan visual alur peluang penjualan dari prospek hingga menang/kalah"
      actions={
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Peluang</span>
        </button>
      }
    >
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Memuat alur penjualan...</div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6">
          {STAGES.map((stg) => {
            const stageGroup = pipelineData.find((p) => p.stage === stg.id) || {
              deals: [],
              totalValue: 0,
              count: 0,
            };

            const isDropTarget = dragOverStage === stg.id && draggedDeal?.stage !== stg.id;

            return (
              <div
                key={stg.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverStage !== stg.id) setDragOverStage(stg.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStage(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dealId = draggedDeal?.id || e.dataTransfer.getData('text/plain');
                  const fromStage = draggedDeal?.stage;
                  setDraggedDeal(null);
                  setDragOverStage(null);
                  if (dealId && fromStage !== stg.id) {
                    handleStageChange(dealId, stg.id);
                  }
                }}
                className={`w-76 shrink-0 rounded-2xl border p-3.5 flex flex-col max-h-[calc(100vh-160px)] transition-all ${
                  isDropTarget
                    ? 'bg-purple-50/80 border-[#7033F5] ring-2 ring-[#7033F5]/25'
                    : 'bg-slate-100/90 border-slate-200/80'
                }`}
              >
                {/* Stage Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{stg.label}</span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-slate-200">
                        {stageGroup.count}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                      {formatRupiah(stageGroup.totalValue)}
                    </p>
                  </div>
                </div>

                {/* Deal Cards Container */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[120px]">
                  {stageGroup.deals.length === 0 ? (
                    <div
                      className={`p-6 text-center border border-dashed rounded-xl text-[11px] transition-colors ${
                        isDropTarget
                          ? 'border-[#7033F5] bg-white/80 text-[#7033F5] font-semibold'
                          : 'border-slate-200 text-slate-400'
                      }`}
                    >
                      {isDropTarget ? `Lepaskan untuk pindah ke ${stg.label}` : 'Belum ada peluang'}
                    </div>
                  ) : (
                    stageGroup.deals.map((deal: any) => (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedDeal({ id: deal.id, stage: deal.stage });
                          e.dataTransfer.setData('text/plain', deal.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedDeal(null);
                          setDragOverStage(null);
                        }}
                        className={`bg-white p-3.5 rounded-xl border shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-grab active:cursor-grabbing ${
                          draggedDeal?.id === deal.id
                            ? 'opacity-45 border-[#7033F5] ring-2 ring-[#7033F5]/30 scale-[0.98]'
                            : 'border-slate-200/80'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-1.5 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                              <h4 className="text-xs font-bold text-slate-900 leading-snug">{deal.title}</h4>
                            </div>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-700 shrink-0">
                              {deal.probability}%
                            </span>
                          </div>

                          <div className="mt-2 space-y-1 text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                              <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{deal.customer?.name}</span>
                            </div>
                            {deal.closeDate && (
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>Target: {formatTanggal(deal.closeDate)}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {formatRupiah(deal.value)}
                          </span>

                          <div className="flex items-center gap-1">
                            {/* Quick Stage Mover */}
                            <select
                              value={deal.stage}
                              onChange={(e) => handleStageChange(deal.id, e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-0.5 text-[10px] text-slate-700 font-medium focus:outline-none cursor-pointer"
                            >
                              {STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => handleOpenEdit(deal)}
                              className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                              title="Edit Peluang"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDeleteDeal(deal.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                              title="Hapus Peluang"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Peluang */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Tambah Peluang Penjualan Baru"
        subtitle="Daftarkan deal potensial ke dalam alur penjualan"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Judul Peluang / Proyek *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Contoh: Implementasi CRM & Sistem Faktur Multi-User"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Pelanggan *</label>
            <select
              required
              value={formData.customerId}
              onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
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
              <label className="block font-semibold text-slate-700 mb-1">Nilai Peluang (IDR) *</label>
              <input
                type="number"
                required
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                placeholder="Contoh: 75000000"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tahap Awal</label>
              <select
                value={formData.stage}
                onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Probabilitas Menang (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.probability}
                onChange={(e) => setFormData({ ...formData, probability: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estimasi Tanggal Closing</label>
              <input
                type="date"
                value={formData.closeDate}
                onChange={(e) => setFormData({ ...formData, closeDate: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Peluang</label>
            <textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Rangkuman diskusi atau spesifikasi yang diinginkan klien..."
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
              {submitting ? 'Menyimpan...' : 'Simpan Peluang'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Peluang */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Peluang Penjualan"
        subtitle="Perbarui nilai, probabilitas, atau tahap deal penjualan"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Judul Peluang / Proyek *</label>
            <input
              type="text"
              required
              value={editFormData.title}
              onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nilai Peluang (IDR) *</label>
              <input
                type="number"
                required
                value={editFormData.value}
                onChange={(e) => setEditFormData({ ...editFormData, value: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tahap Alur</label>
              <select
                value={editFormData.stage}
                onChange={(e) => setEditFormData({ ...editFormData, stage: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Probabilitas Menang (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={editFormData.probability}
                onChange={(e) => setEditFormData({ ...editFormData, probability: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estimasi Tanggal Closing</label>
              <input
                type="date"
                value={editFormData.closeDate}
                onChange={(e) => setEditFormData({ ...editFormData, closeDate: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Peluang</label>
            <textarea
              rows={3}
              value={editFormData.notes}
              onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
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
              disabled={editSubmitting}
              className="px-5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {editSubmitting ? 'Menyimpan...' : 'Perbarui Peluang'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
