export interface CalculationItemInput {
  name: string;
  description?: string | null;
  productId?: string | null;
  quantity: number;
  unitPrice: number;
  discount?: number;
}

export interface CalculationResult {
  items: Array<CalculationItemInput & { total: number }>;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateFinancialTotals(
  items: CalculationItemInput[],
  discountType: 'FIXED' | 'PERCENT' = 'FIXED',
  discountValue: number = 0,
  taxRate: number = 11
): CalculationResult {
  let subtotal = 0;

  const processedItems = items.map((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const disc = Math.max(0, Number(item.discount) || 0);
    const lineTotal = Math.max(0, qty * price - disc);
    subtotal += lineTotal;
    return {
      ...item,
      quantity: qty,
      unitPrice: price,
      discount: disc,
      total: lineTotal,
    };
  });

  let discountAmount = 0;
  if (discountType === 'PERCENT') {
    const pct = Math.min(100, Math.max(0, Number(discountValue) || 0));
    discountAmount = (subtotal * pct) / 100;
  } else {
    discountAmount = Math.min(subtotal, Math.max(0, Number(discountValue) || 0));
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxableAmount * (Number(taxRate) || 0)) / 100;
  const totalAmount = Math.round(taxableAmount + taxAmount);

  return {
    items: processedItems,
    subtotal,
    discountAmount,
    taxRate: Number(taxRate) || 0,
    taxAmount,
    totalAmount,
  };
}

export const RECURRING_INTERVAL_MONTHS: Record<string, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  SEMI_ANNUAL: 6,
  ANNUAL: 12,
};

export const RECURRING_INTERVAL_LABELS: Record<string, string> = {
  NONE: 'Tidak Berulang',
  MONTHLY: 'Bulanan (1 Bln)',
  QUARTERLY: 'Triwulan (3 Bln)',
  SEMI_ANNUAL: 'Semester (6 Bln)',
  ANNUAL: 'Tahunan (12 Bln)',
};

export function calculateNextBillingDate(
  fromDate: Date,
  interval: string,
  billingDay?: number | null
): Date | null {
  const months = RECURRING_INTERVAL_MONTHS[interval];
  if (!months) return null;

  const base = new Date(fromDate);
  const targetYear = base.getFullYear();
  const targetMonthIndex = base.getMonth() + months;

  // Hitung hari terakhir di bulan target agar tidak overflow (mis. 31 Feb -> 28/29 Feb)
  const lastDayOfTargetMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const desiredDay =
    billingDay && billingDay >= 1 && billingDay <= 31 ? billingDay : base.getDate();
  const clampedDay = Math.min(desiredDay, lastDayOfTargetMonth);

  return new Date(targetYear, targetMonthIndex, clampedDay, 9, 0, 0, 0);
}

export function getCashflowPaymentBreakdown(cf: {
  amount: number;
  paidAmount?: number | null;
  balanceAmount?: number | null;
  status: string;
}): { paidAmount: number; balanceAmount: number } {
  const total = Math.max(0, Number(cf.amount) || 0);
  if (cf.status === 'SUDAH_BAYAR') {
    return { paidAmount: total, balanceAmount: 0 };
  }
  const rawPaid = Number(cf.paidAmount) || 0;
  const paidAmount = Math.min(total, Math.max(0, rawPaid));
  const balanceAmount = Math.max(0, total - paidAmount);
  return { paidAmount, balanceAmount };
}
