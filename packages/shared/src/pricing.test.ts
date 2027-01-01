import { describe, expect, it } from 'vitest';
import {
  calculateOrderTotals,
  computeVoucherDiscount,
  convertFromUsdCents,
  formatMoney,
  validateModifierSelections,
} from './pricing.js';
import type { ModifierGroup, Voucher } from './types.js';

describe('calculateOrderTotals', () => {
  it('computes USD cents totals with discount, tax bps, tip, and shipping cleanly', () => {
    const res = calculateOrderTotals({
      items: [
        { unitPriceMinor: 550, modifiersDeltaMinor: 100, quantity: 2 }, // 1300
        { unitPriceMinor: 425, modifiersDeltaMinor: 0, quantity: 1 }, // 425
      ],
      discountMinor: 200,
      taxRateBps: 825, // 8.25%
      tipPercent: 15,
      shippingFeeMinor: 0,
    });

    expect(res.subtotalMinor).toBe(1725);
    expect(res.discountMinor).toBe(200);
    expect(res.taxableMinor).toBe(1525);
    expect(res.taxMinor).toBe(Math.round((1525 * 825) / 10000)); // 126
    expect(res.tipMinor).toBe(Math.round((1525 * 15) / 100)); // 229
    expect(res.totalMinor).toBe(1525 + 126 + 229);
  });

  it('clamps excessive discounts so total never drops below zero', () => {
    const res = calculateOrderTotals({
      items: [{ unitPriceMinor: 500, modifiersDeltaMinor: 0, quantity: 1 }],
      discountMinor: 9999,
      taxRateBps: 1000,
      tipPercent: 0,
    });

    expect(res.discountMinor).toBe(500);
    expect(res.taxableMinor).toBe(0);
    expect(res.taxMinor).toBe(0);
    expect(res.totalMinor).toBe(0);
  });

  it('converts USD cents to rounded VND dong and formats cleanly', () => {
    expect(convertFromUsdCents(550, 'VND', 25000)).toBe(138000);
    expect(convertFromUsdCents(550, 'USD', 25000)).toBe(550);
    expect(formatMoney(550, 'USD')).toBe('$5.50');
    expect(formatMoney(138000, 'VND')).toContain('138.000');
  });
});

describe('computeVoucherDiscount', () => {
  const baseVoucher: Voucher = {
    id: 'v1',
    tenantId: 't1',
    code: 'MORNING15',
    descriptionEn: '15% off orders $8+',
    descriptionVi: 'Giảm 15% cho đơn từ $8',
    discountType: 'percent',
    discountValue: 15,
    minOrderUsdCents: 800,
    usageLimit: 100,
    usedCount: 10,
    isActive: true,
  };

  it('applies valid percentage voucher above minimum order', () => {
    const res = computeVoucherDiscount(baseVoucher, 1000, 'USD', 25000);
    expect(res.valid).toBe(true);
    expect(res.discountMinor).toBe(150);
  });

  it('rejects voucher below minimum or exhausted', () => {
    expect(computeVoucherDiscount(baseVoucher, 500, 'USD', 25000).valid).toBe(false);
    expect(
      computeVoucherDiscount({ ...baseVoucher, usedCount: 100 }, 1500, 'USD', 25000).valid
    ).toBe(false);
  });
});

describe('validateModifierSelections', () => {
  const groups: ModifierGroup[] = [
    {
      id: 'g-size',
      tenantId: 't1',
      slug: 'size',
      nameEn: 'Size',
      nameVi: 'Kích cỡ',
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 's-reg', groupId: 'g-size', nameEn: '12oz', nameVi: 'Vừa', priceDeltaUsdCents: 0, isAvailable: true },
        { id: 's-lg', groupId: 'g-size', nameEn: '16oz', nameVi: 'Lớn', priceDeltaUsdCents: 75, isAvailable: true },
      ],
    },
    {
      id: 'g-milk',
      tenantId: 't1',
      slug: 'milk',
      nameEn: 'Milk',
      nameVi: 'Sữa',
      minSelect: 0,
      maxSelect: 1,
      options: [
        { id: 'm-oat', groupId: 'g-milk', nameEn: 'Oat Milk', nameVi: 'Sữa yến mạch', priceDeltaUsdCents: 85, isAvailable: true },
      ],
    },
  ];

  it('accepts valid selection counts and rejects missing/unknown options', () => {
    expect(validateModifierSelections(groups, ['s-reg', 'm-oat']).valid).toBe(true);
    expect(validateModifierSelections(groups, ['m-oat']).valid).toBe(false);
    expect(validateModifierSelections(groups, ['s-reg', 's-lg']).valid).toBe(false);
    expect(validateModifierSelections(groups, ['s-reg', 'hacked']).valid).toBe(false);
  });
});
