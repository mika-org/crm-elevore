import { jsPDF } from 'jspdf';
import { formatTanggalLengkap } from './formatters';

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

function formatRpCompact(amount: number | string | null | undefined): string {
  const num = Math.round(Number(amount) || 0);
  return `Rp${new Intl.NumberFormat('id-ID').format(num)}`;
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
  logoDataUrl: string | null
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const navy: [number, number, number] = [24, 35, 63];

  // 1. Center Watermark (subtle background logo)
  if (logoDataUrl) {
    try {
      doc.saveGraphicsState();
      const GState = (doc as any).GState;
      if (GState) {
        doc.setGState(new GState({ opacity: 0.08 }));
      }
      const wmSize = 95;
      doc.addImage(
        logoDataUrl,
        'PNG',
        (pageWidth - wmSize) / 2,
        118,
        wmSize,
        wmSize
      );
      doc.restoreGraphicsState();
    } catch {
      // Abaikan jika watermark gagal dirender
    }
  }

  // 2. Bottom-Right Decorative Swooshes (Coral Red & Teal)
  try {
    // Coral ribbon
    doc.setFillColor(246, 94, 94);
    doc.moveTo(pageWidth - 52, pageHeight - 8);
    doc.curveTo(
      pageWidth - 28,
      pageHeight - 8,
      pageWidth - 10,
      pageHeight - 18,
      pageWidth,
      pageHeight - 36
    );
    doc.lineTo(pageWidth, pageHeight - 20);
    doc.curveTo(
      pageWidth - 12,
      pageHeight - 8,
      pageWidth - 30,
      pageHeight - 4,
      pageWidth - 44,
      pageHeight - 4
    );
    doc.close();
    doc.fill();

    // Teal ribbon
    doc.setFillColor(72, 179, 165);
    doc.moveTo(pageWidth - 65, pageHeight);
    doc.curveTo(
      pageWidth - 35,
      pageHeight - 1,
      pageWidth - 14,
      pageHeight - 7,
      pageWidth,
      pageHeight - 18
    );
    doc.lineTo(pageWidth, pageHeight);
    doc.close();
    doc.fill();
  } catch {
    // Fallback sederhana jika path API tidak tersedia
  }

  // 3. Header Left: Logo + Brand Wordmark
  const brandName = (company.name || 'Elevore').trim();
  const fullLegal = (company.legalName || 'Elevore Digital Business Solutions').trim();
  const subtitle = fullLegal.toLowerCase().startsWith(brandName.toLowerCase())
    ? fullLegal.slice(brandName.length).trim()
    : fullLegal;

  const leftCenterX = 28;
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', leftCenterX - 6, 5.5, 12, 12);
    } catch {}
  }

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

  // 4. Header Right: Website, Phone, Email + small navy icons
  const rightTextX = pageWidth - 26;
  const iconX = pageWidth - 22.5;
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
  doc.setFillColor(...navy);
  doc.rect(0, 27.5, pageWidth * 0.44, 1.4, 'F');
  doc.rect(0, 28.3, pageWidth, 0.6, 'F');
}

function drawStyledDocument(
  doc: jsPDF,
  options: {
    docTitle: string;
    docNumberLabel: string;
    docNumber: string;
    issueDate: string;
    dueDate: string;
    dueDateTextPrefix: string;
    recipientName: string;
    totalLabel: string;
    items: Array<{ name: string; unitPrice: number; quantity: number; total: number }>;
    subtotal: number;
    taxRate: number;
    taxAmount: number;
    discountAmount: number;
    totalAmount: number;
    company: CompanyData;
  }
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 22;
  const tableWidth = pageWidth - marginX * 2; // 166mm

  // Centered Underlined Title (INVOICE / SURAT PENAWARAN)
  let y = 39;
  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(0, 0, 0);
  doc.text(options.docTitle, pageWidth / 2, y, { align: 'center' });
  const titleWidth = doc.getTextWidth(options.docTitle);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.45);
  doc.line(pageWidth / 2 - titleWidth / 2, y + 1, pageWidth / 2 + titleWidth / 2, y + 1);

  // Metadata: Invoice# & Tanggal
  y += 9;
  doc.setFontSize(10.5);
  doc.setFont('times', 'bold');
  doc.text(options.docNumberLabel, marginX + 2, y);
  doc.setFont('times', 'normal');
  doc.text(options.docNumber || '-', marginX + 28, y);

  y += 7;
  doc.setFont('times', 'bold');
  doc.text('Tanggal', marginX + 2, y);
  doc.setFont('times', 'normal');
  doc.text(formatTanggalLengkap(options.issueDate), marginX + 28, y);

  // Ditujukan Kepada & Total Tagihan
  y += 14;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('Ditujukan Kepada', marginX + 2, y);

  y += 7;
  doc.setFont('times', 'bold');
  doc.text(options.recipientName || '-', marginX + 2, y);

  // Right side: Total Tagihan
  const totalBlockX = 128;
  doc.setFont('times', 'normal');
  doc.text(options.totalLabel, totalBlockX, y);
  doc.setFont('times', 'bold');
  doc.setFontSize(12.5);
  doc.text(formatRpCompact(options.totalAmount), totalBlockX, y + 7.5);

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

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.35);

  // Table Header
  doc.rect(xItem, y, colItemW, rowH);
  doc.rect(xHarga, y, colHargaW, rowH);
  doc.rect(xQty, y, colQtyW, rowH);
  doc.rect(xTotal, y, colTotalW, rowH);

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text('Item', xItem + colItemW / 2, y + 5.3, { align: 'center' });
  doc.text('Harga', xHarga + colHargaW / 2, y + 5.3, { align: 'center' });
  doc.text('Qty', xQty + colQtyW / 2, y + 5.3, { align: 'center' });
  doc.text('Total', xTotal + colTotalW / 2, y + 5.3, { align: 'center' });
  y += rowH;

  // Table Rows (pad to minimum 4 rows like template)
  const rawItems = options.items || [];
  const rowCount = Math.max(4, rawItems.length);
  doc.setFont('times', 'normal');
  doc.setFontSize(10);

  for (let i = 0; i < rowCount; i++) {
    const it = rawItems[i];
    doc.rect(xItem, y, colItemW, rowH);
    doc.rect(xHarga, y, colHargaW, rowH);
    doc.rect(xQty, y, colQtyW, rowH);
    doc.rect(xTotal, y, colTotalW, rowH);

    if (it) {
      const label = it.name.length > 34 ? `${it.name.slice(0, 32)}...` : it.name;
      doc.text(label, xItem + 2.5, y + 5.3);
      doc.text(formatRpCompact(it.unitPrice), xHarga + colHargaW / 2, y + 5.3, { align: 'center' });
      doc.text(String(it.quantity), xQty + colQtyW / 2, y + 5.3, { align: 'center' });
      doc.text(formatRpCompact(it.total), xTotal + colTotalW / 2, y + 5.3, { align: 'center' });
    }
    y += rowH;
  }

  // Summary Section (aligned under Harga & Total)
  y += 6.5;
  const labelCenterX = xHarga + colHargaW / 2;
  const valueCenterX = xTotal + colTotalW / 2;

  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('Sub Total', labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(options.subtotal), valueCenterX, y, { align: 'center' });

  y += 7;
  const pajakLabel = options.taxRate > 0 ? `Pajak (${options.taxRate}%)` : 'Pajak';
  doc.text(pajakLabel, labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(options.taxAmount), valueCenterX, y, { align: 'center' });

  y += 7;
  doc.text('Discount', labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(options.discountAmount), valueCenterX, y, { align: 'center' });

  // Thick horizontal divider before Grand Total
  y += 3.5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.75);
  doc.line(xHarga, y, marginX + tableWidth, y);

  y += 5.5;
  doc.setFont('times', 'normal');
  doc.text('Grand Total', labelCenterX, y, { align: 'center' });
  doc.text(formatRpCompact(options.totalAmount), valueCenterX, y, { align: 'center' });

  // Detail Pembayaran
  y += 14;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('Detail Pembayaran', marginX + 2, y);

  const colonX = marginX + 56;
  const valX = marginX + 63;

  y += 7;
  doc.setFont('times', 'normal');
  doc.text('Metode Pembayaran', marginX + 2, y);
  doc.text(':', colonX, y);
  doc.text('Transfer Bank', valX, y);

  y += 7;
  doc.text('Nama Bank', marginX + 2, y);
  doc.text(':', colonX, y);
  doc.text(options.company.bankName || 'Bank Negara Indonesia (BNI)', valX, y);

  y += 7;
  doc.text('No, Rekening', marginX + 2, y);
  doc.text(':', colonX, y);
  const accNum = options.company.bankAccountNumber || '2057408168';
  const accName = options.company.bankAccountName || 'Muhammad Faiz Faqihuddin yusuf';
  doc.text(`${accNum} A.N ${accName}`, valX, y);

  // Closing Paragraph (with bold due date)
  y += 14;
  const dueStr = formatTanggalLengkap(options.dueDate);
  const brandShort = options.company.name || 'Elevore';
  const line1Prefix = options.dueDateTextPrefix;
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
    options.company.legalName || 'Elevore Digital Business Solutions',
    marginX + 2,
    y
  );
}

export async function generateInvoicePdf(invoice: any, company: CompanyData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoDataUrl =
    (company.logoUrl ? await loadImageAsPngDataUrl(company.logoUrl) : null) ||
    (await loadImageAsPngDataUrl('/icon-192.png'));

  drawHeaderAndDecorations(doc, company, logoDataUrl);
  drawStyledDocument(doc, {
    docTitle: 'INVOICE',
    docNumberLabel: 'Invoice#',
    docNumber: invoice.invoiceNumber || '-',
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    dueDateTextPrefix: 'Mohon melakukan pembayaran paling lambat pada tanggal ',
    recipientName: invoice.customer?.name || '-',
    totalLabel: 'Total Tagihan',
    items: (invoice.items || []).map((it: any) => ({
      name: it.name || '-',
      unitPrice: Number(it.unitPrice) || 0,
      quantity: Number(it.quantity) || 1,
      total: Number(it.total) || 0,
    })),
    subtotal: Number(invoice.subtotal) || 0,
    taxRate: Number(invoice.taxRate) || 0,
    taxAmount: Number(invoice.taxAmount) || 0,
    discountAmount: Number(invoice.discountAmount) || 0,
    totalAmount: Number(invoice.totalAmount) || 0,
    company,
  });

  return doc;
}

export async function generateQuotationPdf(quotation: any, company: CompanyData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoDataUrl =
    (company.logoUrl ? await loadImageAsPngDataUrl(company.logoUrl) : null) ||
    (await loadImageAsPngDataUrl('/icon-192.png'));

  drawHeaderAndDecorations(doc, company, logoDataUrl);
  drawStyledDocument(doc, {
    docTitle: 'SURAT PENAWARAN',
    docNumberLabel: 'No. Penawaran',
    docNumber: quotation.quotationNumber || '-',
    issueDate: quotation.date,
    dueDate: quotation.validUntil,
    dueDateTextPrefix: 'Surat penawaran harga ini berlaku hingga tanggal ',
    recipientName: quotation.customer?.name || '-',
    totalLabel: 'Total Penawaran',
    items: (quotation.items || []).map((it: any) => ({
      name: it.name || '-',
      unitPrice: Number(it.unitPrice) || 0,
      quantity: Number(it.quantity) || 1,
      total: Number(it.total) || 0,
    })),
    subtotal: Number(quotation.subtotal) || 0,
    taxRate: Number(quotation.taxRate) || 0,
    taxAmount: Number(quotation.taxAmount) || 0,
    discountAmount: Number(quotation.discountAmount) || 0,
    totalAmount: Number(quotation.totalAmount) || 0,
    company,
  });

  return doc;
}
