import { jsPDF } from 'jspdf';
import { formatRupiah, formatTanggalLengkap, terbilangRupiah } from './formatters';

interface CompanyData {
  name: string;
  legalName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  taxNumber?: string | null;
  bankName?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
}

export function generateQuotationPdf(quotation: any, company: CompanyData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Header / Kop Dokumen
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59); // Slate-800
  doc.text(company.name || 'PT Elevore Digital Solusindo', 20, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  y += 6;
  if (company.address) {
    doc.text(`${company.address}, ${company.city || ''}`, 20, y);
    y += 5;
  }
  doc.text(`Email: ${company.email || '-'} | Telp: ${company.phone || '-'} | NPWP: ${company.taxNumber || '-'}`, 20, y);

  // Garis Pemisah
  y += 8;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(20, y, pageWidth - 20, y);

  // Judul Dokumen
  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('SURAT PENAWARAN HARGA', 20, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Nomor: ${quotation.quotationNumber}`, pageWidth - 20, y, { align: 'right' });

  // Informasi Pelanggan & Tanggal
  y += 10;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(20, y, (pageWidth - 45) / 2, 28, 2, 2, 'F');
  doc.roundedRect(25 + (pageWidth - 45) / 2, y, (pageWidth - 45) / 2, 28, 2, 2, 'F');

  // Kolom Kiri: Tujuan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('DITUJUKAN KEPADA:', 24, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.text(quotation.customer?.name || '-', 24, y + 12);
  doc.setTextColor(100, 116, 139);
  doc.text(quotation.customer?.company || '', 24, y + 17);
  doc.text(`Telp/Email: ${quotation.customer?.phone || quotation.customer?.email || '-'}`, 24, y + 22);

  // Kolom Kanan: Detail Penawaran
  const colRightX = 29 + (pageWidth - 45) / 2;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('DETAIL DOKUMEN:', colRightX, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Tanggal Terbit  : ${formatTanggalLengkap(quotation.date)}`, colRightX, y + 12);
  doc.text(`Berlaku Hingga : ${formatTanggalLengkap(quotation.validUntil)}`, colRightX, y + 17);
  doc.text(`Status          : ${quotation.status}`, colRightX, y + 22);

  // Tabel Item Penawaran
  y += 36;
  doc.setFillColor(30, 41, 59);
  doc.rect(20, y, pageWidth - 40, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('NO', 24, y + 5.5);
  doc.text('DESKRIPSI PRODUK / JASA', 36, y + 5.5);
  doc.text('QTY', 115, y + 5.5, { align: 'right' });
  doc.text('HARGA SATUAN', 145, y + 5.5, { align: 'right' });
  doc.text('JUMLAH (IDR)', pageWidth - 24, y + 5.5, { align: 'right' });

  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  let no = 1;
  for (const item of quotation.items || []) {
    const rowHeight = item.description ? 12 : 8;
    doc.setFillColor(no % 2 === 0 ? 248 : 255, no % 2 === 0 ? 250 : 255, no % 2 === 0 ? 252 : 255);
    doc.rect(20, y, pageWidth - 40, rowHeight, 'F');

    doc.text(String(no), 24, y + 5.5);
    doc.text(item.name, 36, y + 5.5);
    if (item.description) {
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(item.description.slice(0, 50), 36, y + 9.5);
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
    }

    doc.text(String(item.quantity), 115, y + 5.5, { align: 'right' });
    doc.text(formatRupiah(item.unitPrice), 145, y + 5.5, { align: 'right' });
    doc.text(formatRupiah(item.total), pageWidth - 24, y + 5.5, { align: 'right' });

    y += rowHeight;
    no++;
  }

  // Rekapitulasi Finansial
  y += 4;
  const summaryX = 120;
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', summaryX, y);
  doc.text(formatRupiah(quotation.subtotal), pageWidth - 24, y, { align: 'right' });

  if (quotation.discountAmount > 0) {
    y += 6;
    doc.text('Diskon:', summaryX, y);
    doc.text(`- ${formatRupiah(quotation.discountAmount)}`, pageWidth - 24, y, { align: 'right' });
  }

  y += 6;
  doc.text(`PPN (${quotation.taxRate}%):`, summaryX, y);
  doc.text(formatRupiah(quotation.taxAmount), pageWidth - 24, y, { align: 'right' });

  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(summaryX, y, pageWidth - 20, y);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TOTAL AKHIR:', summaryX, y);
  doc.text(formatRupiah(quotation.totalAmount), pageWidth - 24, y, { align: 'right' });

  // Terbilang
  y += 10;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(20, y, pageWidth - 40, 10, 1, 1, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Terbilang: ${terbilangRupiah(quotation.totalAmount)}`, 24, y + 6.5);

  // Rekening Pembayaran & Syarat Ketentuan
  y += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('Rekening Resmi Pembayaran:', 20, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  y += 5;
  doc.text(`${company.bankName || 'BCA'} — No. Rek: ${company.bankAccountNumber || '-'} a/n ${company.bankAccountName || company.name}`, 20, y);

  if (quotation.terms) {
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Syarat & Ketentuan:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const splitTerms = doc.splitTextToSize(quotation.terms, 110);
    y += 4;
    doc.text(splitTerms, 20, y);
  }

  // Tanda Tangan
  const sigX = pageWidth - 65;
  const sigY = y > 220 ? y : 225;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(company.city || 'Jakarta' + `, ${formatTanggalLengkap(new Date())}`, sigX, sigY);
  doc.text(company.name || 'PT Elevore Digital Solusindo', sigX, sigY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Hormat kami,', sigX, sigY + 12);
  doc.text('( Direktur Utama )', sigX, sigY + 35);

  return doc;
}

export function generateInvoicePdf(invoice: any, company: CompanyData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Header / Kop Perusahaan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text(company.name || 'PT Elevore Digital Solusindo', 20, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  y += 6;
  if (company.address) {
    doc.text(`${company.address}, ${company.city || ''}`, 20, y);
    y += 5;
  }
  doc.text(`Email: ${company.email || '-'} | Telp: ${company.phone || '-'} | NPWP: ${company.taxNumber || '-'}`, 20, y);

  y += 8;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(20, y, pageWidth - 20, y);

  // Judul Faktur / Invoice
  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('FAKTUR / INVOICE', 20, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Nomor: ${invoice.invoiceNumber}`, pageWidth - 20, y, { align: 'right' });

  // Status Badge
  y += 6;
  let statusColor: [number, number, number] = [59, 130, 246]; // Blue
  if (invoice.status === 'LUNAS') statusColor = [16, 185, 129]; // Green
  else if (invoice.status === 'JATUH_TEMPO') statusColor = [239, 68, 68]; // Red
  else if (invoice.status === 'SEBAGIAN') statusColor = [245, 158, 11]; // Amber

  doc.setFillColor(...statusColor);
  doc.roundedRect(pageWidth - 45, y - 3, 25, 6, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(invoice.status, pageWidth - 32.5, y + 1.2, { align: 'center' });

  // Informasi Penerima & Tanggal
  y += 6;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(20, y, (pageWidth - 45) / 2, 28, 2, 2, 'F');
  doc.roundedRect(25 + (pageWidth - 45) / 2, y, (pageWidth - 45) / 2, 28, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('TAGIHAN KEPADA:', 24, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customer?.name || '-', 24, y + 12);
  doc.setTextColor(100, 116, 139);
  doc.text(invoice.customer?.company || '', 24, y + 17);
  doc.text(`Alamat: ${invoice.customer?.address || invoice.customer?.city || '-'}`, 24, y + 22);

  const colRightX = 29 + (pageWidth - 45) / 2;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('INFORMASI TAGIHAN:', colRightX, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Tanggal Terbit  : ${formatTanggalLengkap(invoice.issueDate)}`, colRightX, y + 12);
  doc.text(`Jatuh Tempo     : ${formatTanggalLengkap(invoice.dueDate)}`, colRightX, y + 17);
  if (invoice.quotationId) {
    doc.text(`Ref. Penawaran : ${invoice.quotation?.quotationNumber || '-'}`, colRightX, y + 22);
  }

  // Tabel Item
  y += 36;
  doc.setFillColor(30, 41, 59);
  doc.rect(20, y, pageWidth - 40, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('NO', 24, y + 5.5);
  doc.text('DESKRIPSI TAGIHAN', 36, y + 5.5);
  doc.text('QTY', 115, y + 5.5, { align: 'right' });
  doc.text('HARGA SATUAN', 145, y + 5.5, { align: 'right' });
  doc.text('JUMLAH (IDR)', pageWidth - 24, y + 5.5, { align: 'right' });

  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  let no = 1;
  for (const item of invoice.items || []) {
    const rowHeight = item.description ? 12 : 8;
    doc.setFillColor(no % 2 === 0 ? 248 : 255, no % 2 === 0 ? 250 : 255, no % 2 === 0 ? 252 : 255);
    doc.rect(20, y, pageWidth - 40, rowHeight, 'F');

    doc.text(String(no), 24, y + 5.5);
    doc.text(item.name, 36, y + 5.5);
    if (item.description) {
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(item.description.slice(0, 50), 36, y + 9.5);
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
    }

    doc.text(String(item.quantity), 115, y + 5.5, { align: 'right' });
    doc.text(formatRupiah(item.unitPrice), 145, y + 5.5, { align: 'right' });
    doc.text(formatRupiah(item.total), pageWidth - 24, y + 5.5, { align: 'right' });

    y += rowHeight;
    no++;
  }

  // Ringkasan Keuangan Faktur
  y += 4;
  const summaryX = 115;
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', summaryX, y);
  doc.text(formatRupiah(invoice.subtotal), pageWidth - 24, y, { align: 'right' });

  if (invoice.discountAmount > 0) {
    y += 6;
    doc.text('Diskon:', summaryX, y);
    doc.text(`- ${formatRupiah(invoice.discountAmount)}`, pageWidth - 24, y, { align: 'right' });
  }

  y += 6;
  doc.text(`PPN (${invoice.taxRate}%):`, summaryX, y);
  doc.text(formatRupiah(invoice.taxAmount), pageWidth - 24, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Total Tagihan:', summaryX, y);
  doc.text(formatRupiah(invoice.totalAmount), pageWidth - 24, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(16, 185, 129); // Green
  doc.text('Telah Dibayar:', summaryX, y);
  doc.text(formatRupiah(invoice.paidAmount), pageWidth - 24, y, { align: 'right' });

  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(summaryX, y, pageWidth - 20, y);

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(invoice.balanceAmount > 0 ? 220 : 30, invoice.balanceAmount > 0 ? 38 : 41, invoice.balanceAmount > 0 ? 38 : 59);
  doc.text('SISA PIUTANG:', summaryX, y);
  doc.text(formatRupiah(invoice.balanceAmount), pageWidth - 24, y, { align: 'right' });

  // Terbilang
  y += 10;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(20, y, pageWidth - 40, 10, 1, 1, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Terbilang: ${terbilangRupiah(invoice.totalAmount)}`, 24, y + 6.5);

  // Instruksi Pembayaran
  y += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('Instruksi Pembayaran:', 20, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  y += 5;
  doc.text(`Transfer ke: ${company.bankName || 'BCA'}`, 20, y);
  y += 5;
  doc.text(`Nomor Rekening: ${company.bankAccountNumber || '-'} a/n ${company.bankAccountName || company.name}`, 20, y);

  if (invoice.terms) {
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Ketentuan Faktur:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const splitTerms = doc.splitTextToSize(invoice.terms, 110);
    y += 4;
    doc.text(splitTerms, 20, y);
  }

  // Tanda Tangan & Cap Keuangan
  const sigX = pageWidth - 65;
  const sigY = y > 220 ? y : 225;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(company.city || 'Jakarta' + `, ${formatTanggalLengkap(invoice.issueDate)}`, sigX, sigY);
  doc.text('Departemen Keuangan,', sigX, sigY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('( Bagian Keuangan & Pajak )', sigX, sigY + 35);

  return doc;
}
