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
