/**
 * All currency calculations use integer paise (1 INR = 100 paise)
 * to eliminate IEEE-754 floating-point rounding drift.
 */

export function rupeesToPaise(rupees: number | string): number {
  const num = typeof rupees === 'string' ? parseFloat(rupees) : rupees;
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function formatINR(paise: number, options?: { decimals?: number; symbol?: string }): string {
  const symbol = options?.symbol ?? '₹';
  const isWhole = paise % 100 === 0;
  const decimals = options?.decimals !== undefined ? options.decimals : isWhole ? 0 : 2;
  const value = Math.abs(paise) / 100;
  const formatted = value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return paise < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatINRFixed(paise: number, symbol = '₹'): string {
  return formatINR(paise, { decimals: 2, symbol });
}

export function roundQty(qty: number): number {
  if (!Number.isFinite(qty)) return 0;
  return Math.round(qty * 1000) / 1000;
}

export function formatQty(qty: number): string {
  const rounded = roundQty(qty);
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(3).replace(/\.?0+$/, '');
}

export function calculateLineTotalPaise(unitPricePaise: number, quantity: number): number {
  // Multiply using integer milli-units to avoid floating-point glitches
  const qtyMilli = Math.round(quantity * 1000);
  return Math.round((unitPricePaise * qtyMilli) / 1000);
}

export interface BillCalculationInput {
  items: Array<{ lineTotalPaise: number }>;
  discountType: 'flat' | 'percent';
  discountValue: number; // rupees if flat, percent (0-100) if percent
  taxEnabled: boolean;
  taxRatePercent: number;
  roundOffEnabled: boolean;
}

export interface BillTotals {
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  taxPaise: number;
  preRoundTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
}

export function calculateBillTotals(input: BillCalculationInput): BillTotals {
  const subtotalPaise = input.items.reduce((acc, item) => acc + item.lineTotalPaise, 0);

  let discountPaise = 0;
  if (input.discountValue > 0 && subtotalPaise > 0) {
    if (input.discountType === 'flat') {
      discountPaise = Math.min(subtotalPaise, rupeesToPaise(input.discountValue));
    } else {
      const pct = Math.min(100, Math.max(0, input.discountValue));
      discountPaise = Math.round((subtotalPaise * pct) / 100);
    }
  }

  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);

  const taxPaise =
    input.taxEnabled && input.taxRatePercent > 0
      ? Math.round((taxablePaise * input.taxRatePercent) / 100)
      : 0;

  const preRoundTotalPaise = taxablePaise + taxPaise;

  let roundOffPaise = 0;
  if (input.roundOffEnabled) {
    const roundedRupeesPaise = Math.round(preRoundTotalPaise / 100) * 100;
    roundOffPaise = roundedRupeesPaise - preRoundTotalPaise;
  }

  const grandTotalPaise = preRoundTotalPaise + roundOffPaise;

  return {
    subtotalPaise,
    discountPaise,
    taxablePaise,
    taxPaise,
    preRoundTotalPaise,
    roundOffPaise,
    grandTotalPaise,
  };
}

export function calculateMarginPercent(purchasePricePaise: number, sellingPricePaise: number): number {
  if (sellingPricePaise <= 0) return 0;
  return ((sellingPricePaise - purchasePricePaise) / sellingPricePaise) * 100;
}
