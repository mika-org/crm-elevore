import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Elevore CRM — Sistem CRM, Surat Penawaran & Faktur',
  description: 'Aplikasi Enterprise CRM, Manajemen Prospek, Pipeline Penjualan, Surat Penawaran, dan Faktur Berbahasa Indonesia.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
