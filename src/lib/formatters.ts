/**
 * Utility Pemformatan Standar Bisnis Indonesia (id-ID)
 * Sesuai spesifikasi Elevore CRM:
 * - Mata uang default: IDR (Rupiah)
 * - Format tanggal: DD/MM/YYYY
 * - Pemisah ribuan: titik (.)
 * - Pemisah desimal: koma (,)
 * - Zona waktu: Asia/Jakarta
 */

export function formatRupiah(amount: number | null | undefined, includeDecimals = false): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return 'Rp 0';
  }

  const parts = amount.toFixed(includeDecimals ? 2 : 0).split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (includeDecimals && parts[1]) {
    return `Rp ${integerPart},${parts[1]}`;
  }

  return `Rp ${integerPart}`;
}

export function formatTanggal(date: Date | string | null | undefined, includeTime = false): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  if (includeTime) {
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes} WIB`;
  }

  return `${day}/${month}/${year}`;
}

export function formatTanggalLengkap(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

const SATUAN = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

export function terbilang(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n < 12) {
    return SATUAN[n];
  } else if (n < 20) {
    return `${terbilang(n - 10)} Belas`;
  } else if (n < 100) {
    return `${terbilang(Math.floor(n / 10))} Puluh ${terbilang(n % 10)}`.trim();
  } else if (n < 200) {
    return `Seratus ${terbilang(n - 100)}`.trim();
  } else if (n < 1000) {
    return `${terbilang(Math.floor(n / 100))} Ratus ${terbilang(n % 100)}`.trim();
  } else if (n < 2000) {
    return `Seribu ${terbilang(n - 1000)}`.trim();
  } else if (n < 1000000) {
    return `${terbilang(Math.floor(n / 1000))} Ribu ${terbilang(n % 1000)}`.trim();
  } else if (n < 1000000000) {
    return `${terbilang(Math.floor(n / 1000000))} Juta ${terbilang(n % 1000000)}`.trim();
  } else if (n < 1000000000000) {
    return `${terbilang(Math.floor(n / 1000000000))} Miliar ${terbilang(n % 1000000000)}`.trim();
  } else {
    return `${terbilang(Math.floor(n / 1000000000000))} Triliun ${terbilang(n % 1000000000000)}`.trim();
  }
}

export function terbilangRupiah(amount: number): string {
  if (amount === 0) return 'Nol Rupiah';
  const hasil = terbilang(amount);
  return `${hasil} Rupiah`.replace(/\s+/g, ' ');
}
