import type { CurrencyCode, ModifierGroup, Voucher } from './types.js';

export interface PriceLineInput {
  unitPriceMinor: number;
  modifiersDeltaMinor: number;
  quantity: number;
}

export interface PriceCalculationInput {
  items: PriceLineInput[];
  discountMinor: number;
  taxRateBps: number; // e.g., 825 = 8.25%
  tipPercent: number; // e.g., 0, 10, 15, 20
  shippingFeeMinor?: number;
}

export interface PriceCalculationResult {
  subtotalMinor: number;
  discountMinor: number;
  taxableMinor: number;
  taxMinor: number;
  tipMinor: number;
  shippingFeeMinor: number;
  totalMinor: number;
}

/**
 * Converts a base USD-cents catalog price into the target currency's minor unit
 * (USD -> integer cents, VND -> integer dong rounded to nearest 1,000đ).
 */
export function convertFromUsdCents(
  usdCents: number,
  currency: CurrencyCode,
  vndPerUsd: number
): number {
  if (currency === 'USD') {
    return Math.round(usdCents);
  }
  const rawDong = (usdCents / 100) * vndPerUsd;
  return Math.round(rawDong / 1000) * 1000;
}

/**
 * Deterministic server-first integer pricing engine.
 * Avoids floating-point rounding drift across USD cents and VND dong.
 */
export function calculateOrderTotals(input: PriceCalculationInput): PriceCalculationResult {
  const subtotalMinor = input.items.reduce((sum, item) => {
    const qty = Math.max(1, Math.floor(item.quantity));
    const unit = Math.max(0, Math.round(item.unitPriceMinor));
    const modDelta = Math.max(0, Math.round(item.modifiersDeltaMinor));
    return sum + (unit + modDelta) * qty;
  }, 0);

  const clampedDiscount = Math.min(Math.max(0, Math.round(input.discountMinor)), subtotalMinor);
  const taxableMinor = subtotalMinor - clampedDiscount;
  const taxRate = Math.max(0, Math.round(input.taxRateBps));
  const tipPct = Math.min(Math.max(0, input.tipPercent), 100);
  const shippingFeeMinor = Math.max(0, Math.round(input.shippingFeeMinor ?? 0));

  const taxMinor = Math.round((taxableMinor * taxRate) / 10_000);
  const tipMinor = Math.round((taxableMinor * tipPct) / 100);
  const totalMinor = taxableMinor + taxMinor + tipMinor + shippingFeeMinor;

  return {
    subtotalMinor,
    discountMinor: clampedDiscount,
    taxableMinor,
    taxMinor,
    tipMinor,
    shippingFeeMinor,
    totalMinor,
  };
}

export function computeVoucherDiscount(
  voucher: Voucher,
  subtotalMinor: number,
  currency: CurrencyCode,
  vndPerUsd: number
): { valid: boolean; discountMinor: number; reason?: string } {
  if (!voucher.isActive) {
    return { valid: false, discountMinor: 0, reason: 'Voucher is inactive' };
  }
  if (voucher.usedCount >= voucher.usageLimit) {
    return { valid: false, discountMinor: 0, reason: 'Voucher usage limit reached' };
  }
  const minOrderMinor = convertFromUsdCents(voucher.minOrderUsdCents, currency, vndPerUsd);
  if (subtotalMinor < minOrderMinor) {
    return {
      valid: false,
      discountMinor: 0,
      reason: `Minimum order ${formatMoney(minOrderMinor, currency)} required`,
    };
  }

  if (voucher.discountType === 'percent') {
    const raw = Math.round((subtotalMinor * voucher.discountValue) / 100);
    return { valid: true, discountMinor: Math.min(raw, subtotalMinor) };
  }

  const fixedMinor = convertFromUsdCents(voucher.discountValue, currency, vndPerUsd);
  return { valid: true, discountMinor: Math.min(fixedMinor, subtotalMinor) };
}

export function validateModifierSelections(
  groups: ModifierGroup[],
  selectedOptionIds: string[]
): { valid: boolean; error?: string } {
  const uniqueSelected = new Set(selectedOptionIds);
  const allOptionIds = new Set(groups.flatMap((g) => g.options.map((o) => o.id)));

  for (const id of uniqueSelected) {
    if (!allOptionIds.has(id)) {
      return { valid: false, error: `Invalid modifier option: ${id}` };
    }
  }

  for (const group of groups) {
    const count = group.options.filter((opt) => uniqueSelected.has(opt.id)).length;
    if (count < group.minSelect) {
      return {
        valid: false,
        error: `Please select at least ${group.minSelect} option(s) for ${group.nameEn}`,
      };
    }
    if (count > group.maxSelect) {
      return {
        valid: false,
        error: `Select at most ${group.maxSelect} option(s) for ${group.nameEn}`,
      };
    }
  }

  return { valid: true };
}

export function formatMoney(amountMinor: number, currency: CurrencyCode): string {
  if (currency === 'VND') {
    return `${new Intl.NumberFormat('vi-VN').format(Math.round(amountMinor))}₫`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}
