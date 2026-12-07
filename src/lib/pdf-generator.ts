import { jsPDF } from 'jspdf';
import { formatTanggalLengkap, terbilangRupiah } from './formatters';

export interface CompanyData {
  name?: string | null;
  legalName?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  taxNumber?: string | null;
  logoUrl?: string | null;
  bankName?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  TRANSFER_BANK: 'Transfer Bank',
  TUNAI: 'Tunai',
  QRIS: 'QRIS',
  KARTU_KREDIT: 'Kartu Kredit',
  GIRO: 'Giro / Cek',
  LAINNYA: 'Lainnya',
};

function formatRpCompact(amount: number | string | null | undefined): string {
  const num = Math.round(Number(amount) || 0);
  return `Rp${new Intl.NumberFormat('id-ID').format(num)}`;
}

function formatPeriodeBulanTahun(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function formatPaymentMethodLabel(method: string | null | undefined): string {
  if (!method) return 'Transfer Bank';
  return PAYMENT_METHOD_LABELS[method] || method.replace(/_/g, ' ');
}

function fitTextToWidth(doc: jsPDF, text: string, maxWidth: number): string {
  if (!text) return '-';
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}...`) > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

async function loadImageAsPngDataUrl(url: string): Promise<string | null> {
  if (typeof window === 'undefined' || !url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const objectUrl = URL.createObjectURL(blob);
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 192;
          canvas.height = img.naturalHeight || 192;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/png');
          URL.revokeObjectURL(objectUrl);
          resolve(dataUrl);
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      img.src = objectUrl;
    });
  } catch {
    return null;
  }
}

function drawHeaderAndDecorations(
  doc: jsPDF,
  company: CompanyData,
  headerLogoDataUrl: string | null,
  watermarkDataUrl: string | null,
  options: {
    wmSize: number;
    wmY: number;
    includeTealSwoosh: boolean;
    swooshScale: number;
    leftCenterX?: number;
    rightTextOffset?: number;
    iconOffset?: number;
    dividerY?: number;
  }
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const navy: [number, number, number] = [24, 35, 63];
  const s = options.swooshScale;

  // 1. Center Watermark (subtle background emblem)
  if (watermarkDataUrl) {
    try {
      doc.saveGraphicsState();
      const GState = (doc as any).GState;
      if (GState) {
        doc.setGState(new GState({ opacity: 0.08 }));
      }
      doc.addImage(
        watermarkDataUrl,
        'PNG',
        (pageWidth - options.wmSize) / 2,
        options.wmY,
        options.wmSize,
        options.wmSize
      );
      doc.restoreGraphicsState();
    } catch {
      // Abaikan jika watermark gagal dirender
    }
  }

  // 2. Bottom-Right Decorative Swooshes
  try {
    // Coral ribbon
    doc.setFillColor(246, 94, 94);
    if (options.includeTealSwoosh) {
      doc.moveTo(pageWidth - 52 * s, pageHeight - 8 * s);
      doc.curveTo(
        pageWidth - 28 * s,
        pageHeight - 8 * s,
        pageWidth - 10 * s,
        pageHeight - 18 * s,
        pageWidth,
        pageHeight - 36 * s
      );
      doc.lineTo(pageWidth, pageHeight - 20 * s);
      doc.curveTo(
        pageWidth - 12 * s,
        pageHeight - 8 * s,
        pageWidth - 30 * s,
        pageHeight - 4 * s,
        pageWidth - 44 * s,
        pageHeight - 4 * s
      );
      doc.close();
      doc.fill();

      // Teal ribbon
      doc.setFillColor(72, 179, 165);
      doc.moveTo(pageWidth - 65 * s, pageHeight);
      doc.curveTo(
        pageWidth - 35 * s,
        pageHeight - 1 * s,
        pageWidth - 14 * s,
        pageHeight - 7 * s,
        pageWidth,
        pageHeight - 18 * s
      );
      doc.lineTo(pageWidth, pageHeight);
      doc.close();
      doc.fill();
    } else {
      // A5 Payment Receipt: single coral swoosh hugging bottom-right corner
      doc.moveTo(pageWidth - 34 * s, pageHeight);
      doc.curveTo(
        pageWidth - 20 * s,
        pageHeight - 2 * s,
        pageWidth - 8 * s,
        pageHeight - 9 * s,
        pageWidth,
        pageHeight - 18 * s
      );
      doc.lineTo(pageWidth, pageHeight);
      doc.close();
      doc.fill();
    }
  } catch {
    // Fallback sederhana jika path API tidak tersedia
  }

  // 3. Header Left: Dokumen Logo Lockup (/icons-docs.png) atau fallback teks
  const leftCenterX = options.leftCenterX ?? 28;
  let headerLogoRendered = false;
  if (headerLogoDataUrl) {
    try {
      const lockupSize = 26;
      doc.addImage(
        headerLogoDataUrl,
        'PNG',
        leftCenterX - lockupSize / 2,
        1.5,
        lockupSize,
        lockupSize
      );
      headerLogoRendered = true;
    } catch {}
  }

  if (!headerLogoRendered) {
    const brandName = (company.name || 'Elevore').trim();
    const fullLegal = (company.legalName || 'Elevore Digital Business Solutions').trim();
    const subtitle = fullLegal.toLowerCase().startsWith(brandName.toLowerCase())
      ? fullLegal.slice(brandName.length).trim()
      : fullLegal;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(14);
    doc.setTextColor(...navy);
    doc.text(brandName.toLowerCase(), leftCenterX, 22, { align: 'center' });

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);
      doc.setTextColor(71, 85, 105);
      doc.text(subtitle, leftCenterX, 25, { align: 'center' });
    }
  }

  // 4. Header Right: Website, Phone, Email + small navy icons
  const rightTextX = pageWidth - (options.rightTextOffset ?? 26);
  const iconX = pageWidth - (options.iconOffset ?? 22.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  const website = company.website || 'Elevore.web.id';
  const phone = company.phone || '+62 857-2424-4474';
  const email = company.email || 'admin@elevore.web.id';

  // Website row
  doc.text(website, rightTextX, 13.5, { align: 'right' });
  doc.setDrawColor(...navy);
  doc.setLineWidth(0.3);
  doc.circle(iconX + 1.5, 12.6, 1.6, 'S');
  doc.line(iconX - 0.1, 12.6, iconX + 3.1, 12.6);
  doc.line(iconX + 1.5, 11.0, iconX + 1.5, 14.2);

  // Phone row
  doc.text(phone, rightTextX, 18.2, { align: 'right' });
  doc.setFillColor(...navy);
  doc.roundedRect(iconX, 16.0, 3.0, 2.8, 0.5, 0.5, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.line(iconX + 0.8, 16.8, iconX + 2.2, 18.1);

  // Email row
  doc.text(email, rightTextX, 22.8, { align: 'right' });
  doc.setFillColor(...navy);
  doc.rect(iconX - 0.3, 20.6, 3.6, 2.6, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.line(iconX - 0.3, 20.6, iconX + 1.5, 22.0);
  doc.line(iconX + 3.3, 20.6, iconX + 1.5, 22.0);

  // 5. Top Divider Bar (thick left half, thin right half)
  const dividerY = options.dividerY ?? 27.5;
  doc.setFillColor(...navy);
  doc.rect(0, dividerY, pageWidth * 0.435, 1.4, 'F');
  doc.rect(0, dividerY + 0.8, pageWidth, 0.6, 'F');
}

/**
 * Dokumen Faktur / Kwitansi Pembayaran — A5 Landscape (210mm x 148mm)
 * Format Payment Receipt sesuai template Elevore.
 */
export async function generateInvoicePdf(invoice: any, company: CompanyData) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a5',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const [headerLogoDataUrl, watermarkDataUrl] = await Promise.all([
    loadImageAsPngDataUrl('/icons-docs.png').then((res) =>
      res || (company.logoUrl ? loadImageAsPngDataUrl(company.logoUrl) : null)
    ),
    loadImageAsPngDataUrl('/icon-192.png'),
  ]);

  drawHeaderAndDecorations(doc, company, headerLogoDataUrl, watermarkDataUrl || headerLogoDataUrl, {
    wmSize: 66,
    wmY: 56,
    includeTealSwoosh: false,
    swooshScale: 1,
    leftCenterX: 25,
    rightTextOffset: 30,
    iconOffset: 26.5,
    dividerY: 28,
  });

  const marginX = 25.5;
  const metaValX = marginX + 26;
  const rightColX = 107;
  const leftColMaxW = rightColX - marginX - 6; // ~75.5mm
  const rightColMaxW = pageWidth - rightColX - 20; // ~83mm
  const fullTextMaxW = pageWidth - marginX * 2; // ~159mm

  // Ambil pembayaran terbaru jika sudah ada catatan pembayaran
  const payments = Array.isArray(invoice.payments) ? invoice.payments : [];
  const latestPayment =
    payments.length > 0
      ? [...payments].sort(
          (a, b) => new Date(b.paymentDate || 0).getTime() - new Date(a.paymentDate || 0).getTime()
        )[0]
      : null;

  const displayDate = latestPayment?.paymentDate || invoice.issueDate || new Date().toISOString();
  const totalAmount = Number(invoice.totalAmount) || 0;
  const paidAmount = Number(invoice.paidAmount) || 0;
  const balanceAmount = Math.max(0, Number(invoice.balanceAmount) || 0);
  const isPartial = paidAmount > 0 && balanceAmount > 0;
  const displayAmount = isPartial ? paidAmount : totalAmount;

  // Keterangan diambil dari item faktur (atau catatan)
  const itemNames = (invoice.items || [])
    .map((it: any) => (it?.name || '').trim())
    .filter(Boolean);
  let keteranganText = 'Pembayaran Layanan';
  if (itemNames.length > 0) {
    const joined = itemNames.join(', ');
    keteranganText = joined.toLowerCase().startsWith('pembayaran')
      ? joined
      : `Pembayaran ${joined}`;
  } else if (invoice.notes) {
    keteranganText = String(invoice.notes).trim();
  }

  const periodeText = formatPeriodeBulanTahun(invoice.issueDate || displayDate);
  const methodText = formatPaymentMethodLabel(latestPayment?.paymentMethod || 'TRANSFER_BANK');
  const customerName = invoice.customer?.name || '-';
  const brandShort = (company.name || 'Elevore').trim();

  // 1. Centered Underlined Title: Payment Receipt
  let y = 39;
  const docTitle = 'Payment Receipt';
  doc.setFont('times', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(0, 0, 0);
  doc.text(docTitle, pageWidth / 2, y, { align: 'center' });
  const titleWidth = doc.getTextWidth(docTitle);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(pageWidth / 2 - titleWidth / 2, y + 1.1, pageWidth / 2 + titleWidth / 2, y + 1.1);

  // 2. Metadata: Kwitansi# & Tanggal
  y = 48;
  doc.setFontSize(11);
  doc.setFont('times', 'bold');
  doc.text('Kwitansi#', marginX, y);
  doc.setFont('times', 'normal');
  doc.text(invoice.invoiceNumber || '-', metaValX, y);

  y += 7;
  doc.setFont('times', 'bold');
  doc.text('Tanggal', marginX, y);
  doc.setFont('times', 'normal');
  doc.text(formatTanggalLengkap(displayDate), metaValX, y);

  // 3. Two-Column Section
  const colStartY = 69;

  // Left Column: Diterima dari, Pembayaran sebesar, Nominal, (Terbilang)
  let leftY = colStartY;
  doc.setFontSize(11);
  doc.setFont('times', 'normal');
  const diterimaPrefix = 'Diterima dari ';
  doc.text(diterimaPrefix, marginX, leftY);
  const diterimaPrefixW = doc.getTextWidth(diterimaPrefix);
  doc.setFont('times', 'bold');
  doc.text(
    fitTextToWidth(doc, customerName, Math.max(20, leftColMaxW - diterimaPrefixW)),
    marginX + diterimaPrefixW,
    leftY
  );

  leftY += 7;
  doc.setFont('times', 'normal');
  doc.text('Pembayaran sebesar', marginX, leftY);

  leftY += 7.5;
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text(formatRpCompact(displayAmount), marginX, leftY);

  leftY += 7;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  const terbilangLines = doc.splitTextToSize(
    `(${terbilangRupiah(Math.round(displayAmount))})`,
    leftColMaxW
  ) as string[];
  doc.text(terbilangLines, marginX, leftY);
  leftY += (terbilangLines.length - 1) * 5.5;

  // Right Column: Keterangan, Detail layanan, Periode, Metode
  let rightY = colStartY;
  doc.setFontSize(11);
  doc.setFont('times', 'bold');
  doc.text('Keterangan', rightColX, rightY);

  rightY += 7;
  doc.setFont('times', 'normal');
  const ketLines = (doc.splitTextToSize(keteranganText, rightColMaxW) as string[]).slice(0, 2);
  doc.text(ketLines, rightColX, rightY);
  rightY += (ketLines.length - 1) * 5.5;

  rightY += 7;
  doc.text(`Periode: ${periodeText}`, rightColX, rightY);

  rightY += 7;
  doc.text(`Metode: ${methodText}`, rightColX, rightY);

  // 4. Closing Statement
  const statementY = Math.max(leftY, rightY) + 14;
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  const statementText = isPartial
    ? `Dengan ini dinyatakan bahwa pembayaran sebagian atas layanan tersebut telah diterima oleh ${brandShort} (sisa tagihan ${formatRpCompact(balanceAmount)}).`
    : `Dengan ini dinyatakan bahwa pembayaran atas layanan tersebut telah diterima oleh ${brandShort} secara penuh.`;
  const statementLines = doc.splitTextToSize(statementText, fullTextMaxW) as string[];
  doc.text(statementLines, marginX, statementY, { lineHeightFactor: 1.55 });

  // 5. Signature / Company Legal Name
  const sigY = Math.min(132, statementY + statementLines.length * 7 + 8);
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(
    company.legalName || 'Elevore Digital Business Solutions',
    marginX,
    sigY
  );

  return doc;
}

/**
 * Dokumen Surat Penawaran (SP) — A4 Portrait (210mm x 297mm)
 */
export async function generateQuotationPdf(quotation: any, company: CompanyData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 22;
  const tableWidth = pageWidth - marginX * 2; // 166mm
  const maxY = pageHeight - 22;

  const [headerLogoDataUrl, watermarkDataUrl] = await Promise.all([
    loadImageAsPngDataUrl('/icons-docs.png').then((res) =>
      res || (company.logoUrl ? loadImageAsPngDataUrl(company.logoUrl) : null)
    ),
    loadImageAsPngDataUrl('/icon-192.png'),
  ]);

  const drawA4Header = () =>
    drawHeaderAndDecorations(doc, company, headerLogoDataUrl, watermarkDataUrl || headerLogoDataUrl, {
      wmSize: 95,
      wmY: 118,
      includeTealSwoosh: true,
      swooshScale: 1,
    });

  drawA4Header();

  const ensureSpace = (neededHeight: number, currentY: number): number => {
    if (currentY + neededHeight <= maxY) return currentY;
    doc.addPage('a4', 'portrait');
    drawA4Header();
    return 39;
  };

  // Centered Underlined Title: SURAT PENAWARAN
  let y = 39;
  const docTitle = 'SURAT PENAWARAN';
  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(0, 0, 0);
  doc.text(docTitle, pageWidth / 2, y, { align: 'center' });
  const titleWidth = doc.getTextWidth(docTitle);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.45);
  doc.line(pageWidth / 2 - titleWidth / 2, y + 1, pageWidth / 2 + titleWidth / 2, y + 1);

  // Metadata: No. Penawaran & Tanggal
  y += 9;
  doc.setFontSize(10.5);
  doc.setFont('times', 'bold');
  doc.text('No. Penawaran', marginX + 2, y);
  doc.setFont('times', 'normal');
  doc.text(quotation.quotationNumber || '-', marginX + 34, y);

  y += 7;
  doc.setFont('times', 'bold');
  doc.text('Tanggal', marginX + 2, y);
  doc.setFont('times', 'normal');
  doc.text(formatTanggalLengkap(quotation.date), marginX + 34, y);

  // Ditujukan Kepada & Total Penawaran
  y += 14;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('Ditujukan Kepada', marginX + 2, y);

  y += 7;
  const totalBlockX = 128;
  doc.setFont('times', 'bold');
  doc.text(
    fitTextToWidth(doc, quotation.customer?.name || '-', totalBlockX - (marginX + 2) - 4),
    marginX + 2,
    y
  );

  doc.setFont('times', 'normal');
  doc.text('Total Penawaran', totalBlockX, y);
  doc.setFont('times', 'bold');
  doc.setFontSize(12.5);
  doc.text(formatRpCompact(quotation.totalAmount), totalBlockX, y + 7.5);

  // Items Table (Bordered Black Grid, min 4 rows)
  y += 18;
  const colItemW = 58;
  const colHargaW = 44;
  const colQtyW = 24;
  const colTotalW = tableWidth - colItemW - colHargaW - colQtyW; // 40mm

  const xItem = marginX;
  const xHarga = xItem + colItemW;
  const xQty = xHarga + colHargaW;
  const xTotal = xQty + colQtyW;
  const rowH = 8;

  const drawTableHeader = (startY: number) => {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.35);
    doc.rect(xItem, startY, colItemW, rowH);
    doc.rect(xHarga, startY, colHargaW, rowH);
    doc.rect(xQty, startY, colQtyW, rowH);
    doc.rect(xTotal, startY, colTotalW, rowH);

    doc.setFont('times', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(0, 0, 0);
    doc.text('Item', xItem + colItemW / 2, startY + 5.3, { align: 'center' });
    doc.text('Harga', xHarga + colHargaW / 2, startY + 5.3, { align: 'center' });
    doc.text('Qty', xQty + colQtyW / 2, startY + 5.3, { align: 'center' });
    doc.text('Total', xTotal + colTotalW / 2, startY + 5.3, { align: 'center' });
  };

  drawTableHeader(y);
  y += rowH;

  const rawItems = (quotation.items || []).map((it: any) => ({
    name: it.name || '-',
    unitPrice: Number(it.unitPrice) || 0,
    quantity: Number(it.quantity) || 1,
    total: Number(it.total) || 0,
  }));
  const rowCount = Math.max(4, rawItems.length);

  for (let i = 0; i < rowCount; i++) {
    if (y + rowH > maxY) {
      doc.addPage('a4', 'portrait');
      drawA4Header();
      y = 39;
      drawTableHeader(y);
      y += rowH;
    }

    const it = rawItems[i];
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.35);
    doc.rect(xItem, y, colItemW, rowH);
    doc.rect(xHarga, y, colHargaW, rowH);
    doc.rect(xQty, y, colQtyW, rowH);
    doc.rect(xTotal, y, colTotalW, rowH);

    if (it) {
      doc.setFont('times', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      const label = fitTextToWidth(doc, it.name, colItemW - 5);
      doc.text(label, xItem + 2.5, y + 5.3);
      doc.text(formatRpCompact(it.unitPrice), xHarga + colHargaW / 2, y + 5.3, { align: 'center' });
      doc.text(String(it.quantity), xQty + colQtyW / 2, y + 5.3, { align: 'center' });
      doc.text(formatRpCompact(it.total), xTotal + colTotalW / 2, y + 5.3, { align: 'center' });
    }
    y += rowH;
  }

  // Summary Section (aligned under Harga & Total)
  y = ensureSpace(34, y);
  y += 6.5;
  const labelCenterX = xHarga + colHargaW / 2;
  const valueCenterX = xTotal + colTotalW / 2;

  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text('Sub Total', labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(quotation.subtotal), valueCenterX, y, { align: 'center' });

  y += 7;
  const taxRate = Number(quotation.taxRate) || 0;
  const pajakLabel = taxRate > 0 ? `Pajak (${taxRate}%)` : 'Pajak';
  doc.text(pajakLabel, labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(quotation.taxAmount), valueCenterX, y, { align: 'center' });

  y += 7;
  doc.text('Discount', labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(quotation.discountAmount), valueCenterX, y, { align: 'center' });

  // Thick horizontal divider before Grand Total
  y += 3.5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.75);
  doc.line(xHarga, y, marginX + tableWidth, y);

  y += 5.5;
  doc.setFont('times', 'bold');
  doc.text('Grand Total', labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(quotation.totalAmount), valueCenterX, y, { align: 'center' });

  // Detail Pembayaran + Closing + Signature
  y = ensureSpace(85, y);
  y += 14;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('Detail Pembayaran', marginX + 2, y);

  const colonX = marginX + 56;
  const valX = marginX + 63;
  const maxValW = marginX + tableWidth - valX;

  y += 7;
  doc.setFont('times', 'normal');
  doc.text('Metode Pembayaran', marginX + 2, y);
  doc.text(':', colonX, y);
  doc.text('Transfer Bank', valX, y);

  y += 7;
  doc.text('Nama Bank', marginX + 2, y);
  doc.text(':', colonX, y);
  doc.text(
    fitTextToWidth(doc, company.bankName || 'Bank Negara Indonesia (BNI)', maxValW),
    valX,
    y
  );

  y += 7;
  doc.text('No. Rekening', marginX + 2, y);
  doc.text(':', colonX, y);
  const accNum = company.bankAccountNumber || '2057408168';
  const accName = company.bankAccountName || 'Muhammad Faiz Faqihuddin yusuf';
  const accLines = doc.splitTextToSize(`${accNum} A.N ${accName}`, maxValW) as string[];
  doc.text(accLines, valX, y);
  if (accLines.length > 1) {
    y += (accLines.length - 1) * 6;
  }

  // Closing Paragraph (with bold validUntil date)
  y += 14;
  const dueStr = formatTanggalLengkap(quotation.validUntil);
  const brandShort = company.name || 'Elevore';
  const line1Prefix = 'Surat penawaran harga ini berlaku hingga tanggal ';
  doc.setFont('times', 'normal');
  doc.text(line1Prefix, marginX + 2, y);
  const prefixW = doc.getTextWidth(line1Prefix);

  doc.setFont('times', 'bold');
  doc.text(`${dueStr}.`, marginX + 2 + prefixW, y);
  const dueW = doc.getTextWidth(`${dueStr}.`);

  doc.setFont('times', 'normal');
  doc.text(' Kami ucapkan', marginX + 2 + prefixW + dueW, y);

  y += 6.5;
  doc.text(`terima kasih atas kepercayaan Anda kepada ${brandShort}.`, marginX + 2, y);

  // Signature
  y += 14;
  doc.text('Hormat kami,', marginX + 2, y);

  y += 14;
  doc.text(
    company.legalName || 'Elevore Digital Business Solutions',
    marginX + 2,
    y
  );

  return doc;
}
