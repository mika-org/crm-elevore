'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Pagination from '@/components/Pagination';
import { CreditCard, CheckCircle2, Calendar, FileText, ArrowUpRight } from 'lucide-react';
import { formatRupiah, formatTanggal, formatTanggalLengkap } from '@/lib/formatters';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    fetch('/api/payments')
      .then((res) => res.json())
      .then((data) => {
        setPayments(data.payments || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Riwayat Pembayaran & Kuitansi"
      subtitle="Daftar seluruh transaksi dana masuk pelunasan faktur dan kuitansi pembayaran"
    >
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-5 py-3.5">No. Bukti Pembayaran</th>
                <th className="px-4 py-3.5">Faktur Terkait</th>
                <th className="px-4 py-3.5">Pelanggan</th>
                <th className="px-4 py-3.5">Tanggal Pembayaran</th>
                <th className="px-4 py-3.5">Metode</th>
                <th className="px-4 py-3.5">No. Referensi</th>
                <th className="px-5 py-3.5 text-right">Nominal Masuk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    Memuat riwayat pembayaran...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    Belum ada riwayat pembayaran yang tercatat.
                  </td>
                </tr>
              ) : (
                payments
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-indigo-600">
                      {p.paymentNumber}
                      <p className="text-[10px] text-slate-400 font-sans mt-0.5 font-normal">
                        Dicatat oleh: {p.createdBy?.name}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-slate-800 font-semibold">
                        {p.invoice?.invoiceNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{p.invoice?.customer?.name}</p>
                      <p className="text-[11px] text-slate-500">{p.invoice?.customer?.code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {formatTanggal(p.paymentDate, true)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {p.paymentMethod.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">
                      {p.referenceNumber || '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-600">
                      {formatRupiah(p.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          totalItems={payments.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </AppShell>
  );
}
