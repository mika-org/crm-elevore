import ExcelJS from 'exceljs';
import { formatTanggal } from './formatters';

const PERIOD_LABELS: Record<string, string> = {
  all: 'Semua Periode',
  this_month: 'Bulan Ini',
  last_3_months: '3 Bulan Terakhir',
  this_year: 'Tahun Ini',
};

const IDR_FORMAT = '"Rp"#,##0;-"Rp"#,##0;"Rp0"';
const PCT_FORMAT = '0"%"';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF18233F' } },
  left: { style: 'thin', color: { argb: 'FF334155' } },
  bottom: { style: 'medium', color: { argb: 'FF18233F' } },
  right: { style: 'thin', color: { argb: 'FF334155' } },
};

const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: { argb: 'FF18233F' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'double', color: { argb: 'FF18233F' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function styleTableHeaderRow(row: ExcelJS.Row, colCount: number, fillArgb = 'FF18233F') {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center', wrapText: true };
    cell.border = HEADER_BORDER;
  }
}

function styleDataRow(
  row: ExcelJS.Row,
  colCount: number,
  isZebra: boolean,
  options?: { highlight?: boolean; currencyCols?: number[]; percentCols?: number[]; centerCols?: number[] }
) {
  row.height = 20;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    const isHighlight = Boolean(options?.highlight);

    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: isHighlight,
      color: { argb: isHighlight ? 'FF0F172A' : 'FF1E293B' },
    };

    if (isHighlight) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
      cell.border = TOTAL_BORDER;
    } else {
      if (isZebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      cell.border = THIN_BORDER;
    }

    if (options?.currencyCols?.includes(c)) {
      cell.numFmt = IDR_FORMAT;
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    } else if (options?.percentCols?.includes(c)) {
      cell.numFmt = PCT_FORMAT;
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    } else if (options?.centerCols?.includes(c)) {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    } else {
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    }
  }
}

export async function exportStyledReportExcel(data: any, period: string) {
  const metrics = data?.metrics || {};
  const cashflow = data?.cashflowSummary || {};
  const agingBuckets = data?.arAging?.buckets || { current: 0, d1_30: 0, d31_60: 0, d60plus: 0 };
  const monthlyStats: any[] = data?.monthlyStats || [];
  const pipelineStages: any[] = data?.pipelineStages || [];
  const expenseByCategory: any[] = data?.expenseByCategory || [];
  const detailList: any[] = data?.detailTransactions || [];

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Elevore CRM';
  wb.created = new Date();

  // ===========================================================================
  // SHEET 1: RINGKASAN
  // ===========================================================================
  const ws1 = wb.addWorksheet('Ringkasan', {
    views: [{ showGridLines: true }],
  });

  ws1.columns = [
    { width: 42 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
  ];

  // Banner Judul
  ws1.mergeCells('A1:E1');
  const titleCell1 = ws1.getCell('A1');
  titleCell1.value = 'LAPORAN FINANSIAL & CRM — ELEVORE DIGITAL BUSINESS SOLUTIONS';
  titleCell1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF18233F' } };
  titleCell1.alignment = { vertical: 'middle', horizontal: 'center' };
  ws1.getRow(1).height = 30;

  ws1.mergeCells('A2:E2');
  const subCell1 = ws1.getCell('A2');
  subCell1.value = `Periode: ${PERIOD_LABELS[period] || period}   |   Tanggal Ekspor: ${formatTanggal(new Date(), true)}`;
  subCell1.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  subCell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  subCell1.alignment = { vertical: 'middle', horizontal: 'center' };
  ws1.getRow(2).height = 20;

  ws1.addRow([]);

  // 1. Ringkasan Keuangan & Laba Rugi
  const finHeader = ws1.addRow(['1. RINGKASAN KEUANGAN & LABA RUGI', 'Nominal (IDR)']);
  styleTableHeaderRow(finHeader, 2, 'FF18233F');

  const finRows: Array<[string, number, boolean?]> = [
    ['Total Omset Faktur Diterbitkan', Math.round(metrics.totalInvoiceAmount || 0)],
    ['Realisasi Pembayaran Faktur (Cash In)', Math.round(metrics.totalPaidAmount || 0)],
    ['Pemasukan Kas Lainnya (Sudah Bayar)', Math.round(cashflow.totalPemasukanKas || 0)],
    ['Total Pemasukan Gabungan', Math.round(cashflow.totalPemasukanGabungan || 0)],
    ['Total Pengeluaran Kas (Sudah Bayar)', Math.round(cashflow.totalPengeluaranKas || 0)],
    ['Laba / Arus Kas Bersih', Math.round(cashflow.labaBersih || 0), true],
    ['Total Piutang Berjalan', Math.round(metrics.totalOutstanding || 0)],
    ['Piutang Lewat Jatuh Tempo', Math.round(metrics.totalOverdue || 0)],
    ['Kewajiban Pengeluaran Belum Bayar', Math.round(cashflow.belumBayarPengeluaran || 0)],
  ];
  finRows.forEach(([label, val, highlight], idx) => {
    const r = ws1.addRow([label, val]);
    styleDataRow(r, 2, idx % 2 === 1, { highlight, currencyCols: [2] });
  });

  ws1.addRow([]);

  // 2. Ringkasan CRM & Penjualan
  const crmHeader = ws1.addRow(['2. RINGKASAN CRM & PENJUALAN', 'Nilai']);
  styleTableHeaderRow(crmHeader, 2, 'FF7033F5');

  const crmRows: Array<[string, number, boolean?]> = [
    ['Total Pelanggan Aktif', metrics.totalCustomers || 0, false],
    ['Total Prospek Masuk', metrics.totalLeads || 0, false],
    ['Prospek Dikonversi', metrics.convertedLeads || 0, false],
    ['Rasio Konversi Prospek', metrics.leadConversionRate || 0, true],
    ['Total Surat Penawaran', metrics.totalQuotations || 0, false],
    ['Penawaran Disetujui', metrics.approvedQuotations || 0, false],
    ['Rasio Persetujuan Penawaran', metrics.quotationWinRate || 0, true],
  ];
  crmRows.forEach(([label, val, isPct], idx) => {
    const r = ws1.addRow([label, val]);
    styleDataRow(r, 2, idx % 2 === 1, {
      percentCols: isPct ? [2] : [],
      centerCols: !isPct ? [2] : [],
    });
  });

  ws1.addRow([]);

  // 3. Ringkasan Umur Piutang (AR Aging)
  const agingHeader = ws1.addRow(['3. RINGKASAN UMUR PIUTANG (AR AGING)', 'Nominal (IDR)']);
  styleTableHeaderRow(agingHeader, 2, 'FF18233F');

  const totalAging =
    (agingBuckets.current || 0) +
    (agingBuckets.d1_30 || 0) +
    (agingBuckets.d31_60 || 0) +
    (agingBuckets.d60plus || 0);

  const agingRows: Array<[string, number, boolean?]> = [
    ['Belum Jatuh Tempo', Math.round(agingBuckets.current || 0)],
    ['Lewat 1 - 30 Hari', Math.round(agingBuckets.d1_30 || 0)],
    ['Lewat 31 - 60 Hari', Math.round(agingBuckets.d31_60 || 0)],
    ['Lewat > 60 Hari', Math.round(agingBuckets.d60plus || 0)],
    ['Total Piutang Belum Lunas', Math.round(totalAging), true],
  ];
  agingRows.forEach(([label, val, highlight], idx) => {
    const r = ws1.addRow([label, val]);
    styleDataRow(r, 2, idx % 2 === 1, { highlight, currencyCols: [2] });
  });

  ws1.addRow([]);

  // 4. Tren Bulanan 12 Bulan
  const monthHeader = ws1.addRow([
    '4. TREN BULANAN TAHUN BERJALAN',
    'Omset Faktur',
    'Pemasukan Lunas',
    'Pengeluaran Kas',
    'Arus Kas Bersih',
  ]);
  styleTableHeaderRow(monthHeader, 5, 'FF18233F');

  let totSales = 0;
  let totProfit = 0;
  let totExpense = 0;
  monthlyStats.forEach((m, idx) => {
    const s = Math.round(m.sales || 0);
    const p = Math.round(m.profit || 0);
    const e = Math.round(m.expense || 0);
    const n = Math.round(m.net || 0);
    totSales += s;
    totProfit += p;
    totExpense += e;
    const r = ws1.addRow([m.month, s, p, e, n]);
    styleDataRow(r, 5, idx % 2 === 1, { currencyCols: [2, 3, 4, 5] });
  });
  const monthTotalRow = ws1.addRow(['TOTAL TAHUN BERJALAN', totSales, totProfit, totExpense, totProfit - totExpense]);
  styleDataRow(monthTotalRow, 5, false, { highlight: true, currencyCols: [2, 3, 4, 5] });

  ws1.addRow([]);

  // 5. Distribusi Pipeline Penjualan
  const pipeHeader = ws1.addRow(['5. DISTRIBUSI PIPELINE PENJUALAN', 'Jumlah Deal', 'Total Nilai (IDR)']);
  styleTableHeaderRow(pipeHeader, 3, 'FF7033F5');

  let totDeals = 0;
  let totPipeVal = 0;
  pipelineStages.forEach((s, idx) => {
    totDeals += s.count || 0;
    totPipeVal += Math.round(s.totalValue || 0);
    const r = ws1.addRow([s.stage, s.count || 0, Math.round(s.totalValue || 0)]);
    styleDataRow(r, 3, idx % 2 === 1, { centerCols: [2], currencyCols: [3] });
  });
  const pipeTotalRow = ws1.addRow(['TOTAL PIPELINE', totDeals, totPipeVal]);
  styleDataRow(pipeTotalRow, 3, false, { highlight: true, centerCols: [2], currencyCols: [3] });

  ws1.addRow([]);

  // 6. Pengeluaran per Kategori
  const expHeader = ws1.addRow(['6. PENGELUARAN OPERASIONAL PER KATEGORI', 'Jml Transaksi', 'Total (IDR)', 'Porsi']);
  styleTableHeaderRow(expHeader, 4, 'FF18233F');

  if (expenseByCategory.length === 0) {
    const emptyR = ws1.addRow(['Belum ada pengeluaran lunas pada periode ini', 0, 0, 0]);
    styleDataRow(emptyR, 4, false, { centerCols: [2], currencyCols: [3], percentCols: [4] });
  } else {
    expenseByCategory.forEach((c, idx) => {
      const r = ws1.addRow([c.category, c.count || 0, Math.round(c.total || 0), c.percent || 0]);
      styleDataRow(r, 4, idx % 2 === 1, { centerCols: [2], currencyCols: [3], percentCols: [4] });
    });
  }

  // ===========================================================================
  // SHEET 2: DETAIL TRANSAKSI LENGKAP
  // ===========================================================================
  const ws2 = wb.addWorksheet('Detail Transaksi', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: true }],
  });

  ws2.columns = [
    { width: 6 },  // No
    { width: 20 }, // Kode
    { width: 16 }, // Sumber
    { width: 20 }, // Jenis
    { width: 15 }, // Tanggal
    { width: 18 }, // Jatuh Tempo / Tgl Bayar
    { width: 26 }, // Pelanggan / Kategori
    { width: 38 }, // Judul / Rincian Item
    { width: 18 }, // Subtotal
    { width: 15 }, // Diskon
    { width: 10 }, // PPN %
    { width: 15 }, // PPN IDR
    { width: 18 }, // Total
    { width: 18 }, // Terbayar
    { width: 18 }, // Sisa
    { width: 15 }, // Status
    { width: 18 }, // Metode Bayar
    { width: 18 }, // Referensi
    { width: 30 }, // Catatan
  ];

  // Banner Judul Sheet 2
  ws2.mergeCells('A1:S1');
  const titleCell2 = ws2.getCell('A1');
  titleCell2.value = 'DETAIL TRANSAKSI FAKTUR, KAS & KEUANGAN — ELEVORE';
  titleCell2.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF18233F' } };
  titleCell2.alignment = { vertical: 'middle', horizontal: 'center' };
  ws2.getRow(1).height = 30;

  ws2.mergeCells('A2:S2');
  const subCell2 = ws2.getCell('A2');
  subCell2.value = `Periode: ${PERIOD_LABELS[period] || period}   |   Total Baris: ${detailList.length} transaksi   |   Tanggal Ekspor: ${formatTanggal(new Date(), true)}`;
  subCell2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  subCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  subCell2.alignment = { vertical: 'middle', horizontal: 'center' };
  ws2.getRow(2).height = 20;

  ws2.addRow([]);

  const detailHeaderRow = ws2.addRow([
    'No',
    'Kode / Nomor',
    'Sumber',
    'Jenis',
    'Tanggal',
    'Jatuh Tempo / Bayar',
    'Pelanggan / Kategori',
    'Judul / Rincian Item',
    'Subtotal',
    'Diskon',
    'PPN',
    'Nominal PPN',
    'Total',
    'Terbayar',
    'Sisa',
    'Status',
    'Metode Bayar',
    'No. Referensi',
    'Catatan',
  ]);
  styleTableHeaderRow(detailHeaderRow, 19, 'FF18233F');

  // AutoFilter pada header tabel Sheet 2
  ws2.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: 19 },
  };

  let sumSubtotal = 0;
  let sumDiscount = 0;
  let sumTax = 0;
  let sumTotal = 0;
  let sumPaid = 0;
  let sumBalance = 0;

  detailList.forEach((t, idx) => {
    const sub = Math.round(t.subtotal || 0);
    const disc = Math.round(t.discountAmount || 0);
    const tax = Math.round(t.taxAmount || 0);
    const tot = Math.round(t.totalAmount || 0);
    const paid = Math.round(t.paidAmount || 0);
    const bal = Math.round(t.balanceAmount || 0);

    sumSubtotal += sub;
    sumDiscount += disc;
    sumTax += tax;
    sumTotal += tot;
    sumPaid += paid;
    sumBalance += bal;

    const r = ws2.addRow([
      idx + 1,
      t.code,
      t.source,
      t.type,
      t.transactionDate ? formatTanggal(t.transactionDate) : '-',
      t.dueDate ? formatTanggal(t.dueDate) : '-',
      t.category || '-',
      t.title || '-',
      sub,
      disc,
      Number(t.taxRate || 0),
      tax,
      tot,
      paid,
      bal,
      t.status,
      (t.paymentMethod || '-').replace(/_/g, ' '),
      t.referenceNumber || '-',
      t.notes || '-',
    ]);

    styleDataRow(r, 19, idx % 2 === 1, {
      centerCols: [1, 3, 4, 5, 6, 16, 17],
      currencyCols: [9, 10, 12, 13, 14, 15],
      percentCols: [11],
    });
  });

  // Baris Grand Total di akhir Sheet 2
  const grandRow = ws2.addRow([
    '',
    'TOTAL KESELURUHAN',
    '',
    '',
    '',
    '',
    '',
    `${detailList.length} Transaksi`,
    sumSubtotal,
    sumDiscount,
    '',
    sumTax,
    sumTotal,
    sumPaid,
    sumBalance,
    '',
    '',
    '',
    '',
  ]);
  styleDataRow(grandRow, 19, false, {
    highlight: true,
    currencyCols: [9, 10, 12, 13, 14, 15],
  });

  // Generate & Download file .xlsx di browser
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `Laporan_Elevore_${period}_${dateTag}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
