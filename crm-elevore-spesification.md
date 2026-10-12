# Instruksi Tambahan — CRM, Invoicing & Surat Penawaran

## 1. Bahasa Aplikasi

Seluruh aplikasi wajib menggunakan **Bahasa Indonesia** sebagai bahasa utama, meliputi:

- Dashboard dan menu navigasi.
- Formulir input dan label.
- Tombol aksi.
- Tabel dan filter.
- Notifikasi sukses dan gagal.
- Pesan validasi.
- Halaman login dan pengaturan.
- Surat penawaran dan invoice dalam format PDF.
- Email pemberitahuan.
- Laporan dan ekspor data.
- Dokumentasi proyek untuk pengguna.

Gunakan istilah bisnis yang konsisten, seperti:

| Istilah | Penggunaan |
|---|---|
| Dashboard | Dasbor |
| Leads | Prospek |
| Customers | Pelanggan |
| Contacts | Kontak |
| Sales Pipeline | Alur Penjualan |
| Quotations | Surat Penawaran |
| Invoices | Faktur / Invoice |
| Payments | Pembayaran |
| Outstanding | Piutang Belum Dibayar |
| Overdue | Jatuh Tempo Terlewat |
| Products & Services | Produk & Jasa |
| Reports | Laporan |
| Settings | Pengaturan |
| Audit Logs | Riwayat Aktivitas Sistem |

Nama variabel, fungsi, model Prisma, dan nama tabel database boleh menggunakan Bahasa Inggris untuk menjaga konsistensi kode. Namun, seluruh teks yang tampil kepada pengguna wajib menggunakan Bahasa Indonesia.

Gunakan format lokal Indonesia:

- Bahasa: `id-ID`
- Mata uang default: `IDR` (Rupiah).
- Format tanggal: `DD/MM/YYYY`.
- Pemisah ribuan: titik.
- Pemisah desimal: koma.
- Zona waktu default: `Asia/Jakarta`.

Contoh tampilan nominal: `Rp1.500.000,00`. Format nominal tanpa desimal dapat digunakan pada dokumen apabila sesuai dengan pengaturan perusahaan.

Pastikan semua teks mudah dipahami pengguna bisnis di Indonesia dan hindari penggunaan istilah teknis berlebihan pada antarmuka.

## 2. Penyimpanan File — Tanpa S3 untuk Tahap Awal

Integrasi Amazon S3, Cloudflare R2, MinIO, dan layanan object storage lainnya **tidak perlu diimplementasikan pada tahap awal**.

Gunakan penyimpanan lokal pada server untuk file yang memang diperlukan, seperti:

- Logo perusahaan.
- Lampiran pelanggan.
- Bukti pembayaran.
- PDF surat penawaran.
- PDF invoice.
- Dokumen pendukung lainnya.

### Ketentuan Penyimpanan Lokal

- Simpan file di direktori khusus di luar direktori publik aplikasi.
- Gunakan konfigurasi direktori melalui environment variable.
- Contoh direktori produksi: `/var/www/storage-crm/`.
- Simpan metadata file di PostgreSQL melalui Prisma.
- Simpan path relatif file, nama asli, nama file internal, MIME type, ukuran, pemilik data, dan waktu unggah.
- Gunakan nama file internal yang unik untuk mencegah benturan nama.
- Validasi tipe file dan ukuran file.
- Batasi akses unduh berdasarkan autentikasi dan otorisasi pengguna.
- Jangan menyimpan file sensitif langsung di dalam folder `public/`.
- Jangan menghapus file yang masih digunakan dokumen aktif.
- Sediakan mekanisme penghapusan file yang aman dan tercatat.
- Pastikan direktori penyimpanan memiliki permission yang sesuai dengan pengguna yang menjalankan aplikasi.

Untuk PDF yang dibuat secara otomatis, file boleh disimpan secara lokal atau dibuat saat diminta, sesuai kebutuhan performa dan retensi dokumen.

### Konfigurasi Environment

Gunakan konfigurasi sederhana:

```env
FILE_STORAGE_DRIVER=local
FILE_STORAGE_PATH=/var/www/storage-crm
```

Jangan menambahkan variabel kredensial S3 pada tahap ini.

### Persiapan Migrasi ke S3

Walaupun integrasi S3 ditunda, buat abstraksi layanan penyimpanan agar migrasi di masa mendatang tidak mengharuskan perubahan besar pada modul CRM, surat penawaran, invoice, dan pembayaran.

Contoh struktur:

```text
src/
└── lib/
    └── storage/
        ├── storage.interface.ts
        ├── local-storage.service.ts
        └── storage.factory.ts
```

Implementasikan antarmuka penyimpanan dan driver lokal terlebih dahulu. Jangan membuat driver S3 yang belum digunakan atau menambahkan dependensi S3 tanpa kebutuhan.

Ketika integrasi S3 dibutuhkan pada fase berikutnya, implementasikan driver tambahan yang mengikuti antarmuka yang sama.

## 3. Penyesuaian Tahapan Development

Urutan implementasi:

1. Fondasi Next.js, TypeScript, PostgreSQL, Prisma, autentikasi, dan hak akses.
2. Modul CRM: prospek, pelanggan, kontak, aktivitas, dan alur penjualan.
3. Produk dan jasa.
4. Surat penawaran, persetujuan, revisi, dan PDF.
5. Invoice, pembayaran, kuitansi, dan piutang.
6. Laporan, pengaturan perusahaan, notifikasi, dan audit log.
7. Pengujian, keamanan, optimasi, dan deployment ke Ubuntu menggunakan PM2 dan Nginx.

Integrasi S3 **bukan bagian dari fase awal**. Jadikan sebagai pengembangan lanjutan setelah seluruh fitur inti aplikasi stabil.

## 4. Ketentuan Akhir

Bangun aplikasi yang benar-benar berfungsi, bukan sekadar desain dashboard atau prototipe.

- Seluruh antarmuka menggunakan Bahasa Indonesia.
- Seluruh data bisnis tersimpan di PostgreSQL.
- Seluruh akses database menggunakan Prisma ORM.
- Semua perhitungan finansial dilakukan dan divalidasi di sisi server.
- PDF surat penawaran dan invoice menggunakan format profesional berbahasa Indonesia.
- Penyimpanan file menggunakan disk lokal.
- Struktur penyimpanan dirancang agar mudah diperluas ke S3 pada masa mendatang.
- Jangan menggunakan Docker.
- Pastikan aplikasi siap dijalankan di server Ubuntu menggunakan PM2 dan Nginx.

Mulai dari perancangan arsitektur, skema Prisma, relasi database, dan aturan bisnis. Implementasikan aplikasi secara bertahap dan uji setiap modul sebelum melanjutkan ke tahap berikutnya.