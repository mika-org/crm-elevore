'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import {
  Users,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { formatTanggal } from '@/lib/formatters';

const ROLE_LABELS: Record<string, { label: string; style: string }> = {
  ADMIN: { label: 'Super Admin', style: 'bg-purple-50 text-[#7033F5]' },
  MANAGER: { label: 'Manager', style: 'bg-indigo-50 text-indigo-700' },
  SALES: { label: 'Sales', style: 'bg-emerald-50 text-emerald-700' },
  FINANCE: { label: 'Finance', style: 'bg-amber-50 text-amber-700' },
};

export default function AccountsPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal Tambah / Edit Akun
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('SALES');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchUsers = async () => {
    try {
      const url = new URL('/api/users', window.location.origin);
      if (roleFilter !== 'ALL') url.searchParams.set('role', roleFilter);
      if (search) url.searchParams.set('q', search);

      const res = await fetch(url.toString());
      const data = await res.json();

      if (!res.ok) {
        setAccessError(data.error || 'Tidak memiliki akses ke manajemen akun.');
        setLoading(false);
        return;
      }

      setAccessError('');
      setUsers(data.users || []);
      setCurrentUserId(data.currentUserId || '');
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchUsers();
  }, [roleFilter, search]);

  const openCreateModal = () => {
    setEditingUser(null);
    setUsername('');
    setName('');
    setEmail('');
    setPhone('');
    setRole('SALES');
    setPassword('');
    setShowPassword(false);
    setIsActive(true);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (u: any) => {
    setEditingUser(u);
    setUsername(u.username || '');
    setName(u.name || '');
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setRole(u.role || 'SALES');
    setPassword('');
    setShowPassword(false);
    setIsActive(Boolean(u.isActive));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      const payload: any = {
        username,
        name,
        email: email || null,
        phone: phone || null,
        role,
        isActive,
      };
      if (password.trim()) {
        payload.password = password;
      }

      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || 'Gagal menyimpan akun.');
        return;
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch {
      setFormError('Terjadi kesalahan saat menyimpan akun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (u: any) => {
    if (u.id === currentUserId) {
      alert('Anda tidak dapat menonaktifkan akun yang sedang digunakan.');
      return;
    }
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      const data = await res.json();
      if (res.ok) fetchUsers();
      else alert(data.error || 'Gagal mengubah status akun.');
    } catch {
      alert('Terjadi kesalahan.');
    }
  };

  const handleDelete = async (u: any) => {
    if (u.id === currentUserId) {
      alert('Anda tidak dapat menghapus akun yang sedang digunakan.');
      return;
    }
    if (!confirm(`Hapus akun @${u.username} (${u.name})?`)) return;
    try {
      const res = await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) fetchUsers();
      else alert(data.error || 'Gagal menghapus akun.');
    } catch {
      alert('Terjadi kesalahan.');
    }
  };

  const paginatedUsers = users.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <AppShell
      title="Manajemen Akun Pengguna"
      subtitle="Kelola akun login username, peran (role), reset kata sandi, dan status akses tim"
      actions={
        !accessError && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7033F5] hover:bg-[#5E26D9] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Akun</span>
          </button>
        )
      }
    >
      {accessError ? (
        <div className="bg-white p-8 rounded-2xl border border-rose-200 text-center space-y-2 max-w-lg mx-auto mt-10">
          <ShieldCheck className="w-8 h-8 text-rose-500 mx-auto" />
          <h2 className="text-sm font-bold text-slate-900">Akses Terbatas</h2>
          <p className="text-xs text-slate-500">{accessError}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari username, nama, atau email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#7033F5]"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#7033F5]"
              >
                <option value="ALL">Semua Role</option>
                <option value="ADMIN">Super Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="SALES">Sales</option>
                <option value="FINANCE">Finance</option>
              </select>
            </div>
          </div>

          {/* Tabel Akun */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="px-5 py-3.5">Username & Nama</th>
                    <th className="px-4 py-3.5">Kontak</th>
                    <th className="px-4 py-3.5 text-center">Role</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5">Dibuat</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-slate-400">
                        Memuat daftar akun...
                      </td>
                    </tr>
                  ) : paginatedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        Tidak ada akun yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedUsers.map((u) => {
                      const roleInfo = ROLE_LABELS[u.role] || {
                        label: u.role,
                        style: 'bg-slate-100 text-slate-700',
                      };
                      const isSelf = u.id === currentUserId;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#7033F5] to-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                {(u.name || 'U').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                  <span>{u.name}</span>
                                  {isSelf && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9px] font-bold">
                                      Anda
                                    </span>
                                  )}
                                </p>
                                <p className="font-mono text-[11px] text-[#7033F5] font-semibold">@{u.username}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            <p className="font-medium text-slate-800">{u.email || '-'}</p>
                            {u.phone && <p className="text-[11px] text-slate-400">{u.phone}</p>}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${roleInfo.style}`}>
                              {roleInfo.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleActive(u)}
                              title={isSelf ? 'Akun Anda sendiri' : 'Klik untuk ubah status aktif'}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                                u.isActive
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              } ${isSelf ? 'cursor-default opacity-80' : 'cursor-pointer'}`}
                            >
                              {u.isActive ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Aktif</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3 h-3" />
                                  <span>Nonaktif</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-slate-500">{formatTanggal(u.createdAt)}</td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Akun / Reset Password"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(u)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                  title="Hapus Akun"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              totalItems={users.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Akun */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
        subtitle={
          editingUser
            ? `Memperbarui akun @${editingUser.username}`
            : 'Buat akun baru untuk login menggunakan username & kata sandi'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Username Login *</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                placeholder="Contoh: budi.sales"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#7033F5]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#7033F5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Role / Hak Akses *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7033F5]"
              >
                <option value="ADMIN">Super Admin (Akses Penuh)</option>
                <option value="MANAGER">Manager</option>
                <option value="SALES">Sales</option>
                <option value="FINANCE">Finance</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {editingUser ? 'Reset Kata Sandi (Opsional)' : 'Kata Sandi *'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={!editingUser}
                  minLength={editingUser ? undefined : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUser ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 pr-9 text-xs text-slate-900 focus:outline-none focus:border-[#7033F5]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email (Opsional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@elevore.web.id"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#7033F5]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. Telepon / WA (Opsional)</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxx"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#7033F5]"
              />
            </div>
          </div>

          {(!editingUser || editingUser.id !== currentUserId) && (
            <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded accent-[#7033F5]"
              />
              <span className="font-semibold text-slate-700">Akun Aktif (diizinkan masuk ke sistem)</span>
            </label>
          )}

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
              {submitting ? 'Menyimpan...' : editingUser ? 'Simpan Perubahan' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
