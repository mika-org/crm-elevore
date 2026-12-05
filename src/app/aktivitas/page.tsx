'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Pagination from '@/components/Pagination';
import { History, Filter, User, Shield } from 'lucide-react';
import { formatTanggal } from '@/lib/formatters';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchLogs = async () => {
    try {
      const url = new URL('/api/audit-logs', window.location.origin);
      if (entityFilter !== 'ALL') url.searchParams.set('entity', entityFilter);

      const res = await fetch(url.toString());
      const data = await res.json();
      setLogs(data.logs || []);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchLogs();
  }, [entityFilter]);

  return (
    <AppShell
      title="Riwayat Aktivitas Sistem (Audit Log)"
      subtitle="Pencatatan kronologis aktivitas pengguna, otentikasi, dan perubahan data bisnis"
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Semua Entitas</option>
              <option value="User">Otentikasi / User</option>
              <option value="Lead">Prospek (Lead)</option>
              <option value="Customer">Pelanggan (Customer)</option>
              <option value="Deal">Alur Penjualan (Deal)</option>
              <option value="Quotation">Surat Penawaran</option>
              <option value="Invoice">Faktur / Invoice</option>
              <option value="Payment">Pembayaran</option>
              <option value="Cashflow">Kas & Keuangan</option>
              <option value="StoredFile">File Dokumen</option>
            </select>
          </div>
          <span className="text-xs text-slate-400">Menampilkan {logs.length} riwayat terakhir</span>
        </div>

        {/* Tabel Log Aktivitas */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3.5">Waktu Aktivitas</th>
                  <th className="px-4 py-3.5">Aksi / Operasi</th>
                  <th className="px-4 py-3.5">Pengguna</th>
                  <th className="px-5 py-3.5">Keterangan / Rincian Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-slate-400">
                      Memuat riwayat aktivitas...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-12 text-slate-400">
                      Belum ada riwayat aktivitas yang tercatat.
                    </td>
                  </tr>
                ) : (
                  logs
                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                    .map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5 text-slate-600 font-medium whitespace-nowrap">
                        {formatTanggal(log.createdAt, true)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{log.user?.name || 'Sistem'}</span>
                          {log.user?.role && (
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">
                              ({log.user.role})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {log.details}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={logs.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>
    </AppShell>
  );
}
