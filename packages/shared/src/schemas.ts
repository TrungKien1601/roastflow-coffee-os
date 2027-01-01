import { z } from 'zod';

export const orderItemInputSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(25),
  selectedOptionIds: z.array(z.string().min(1)).default([]),
  note: z.string().max(160).optional(),
});

export const createOrderSchema = z.object({
  branchId: z.string().min(1),
  orderType: z.enum(['pickup', 'dine_in', 'delivery']),
  tableCode: z.string().max(24).optional(),
  pickupSlotId: z.string().optional(),
  customerName: z.string().trim().min(1, 'Name is required').max(80),
  customerPhone: z.string().trim().min(6, 'Phone is required').max(24),
  customerEmail: z.string().email().optional().or(z.literal('')),
  deliveryAddress: z.string().max(240).optional(),
  currency: z.enum(['USD', 'VND']).default('USD'),
  tipPercent: z.number().min(0).max(50).default(10),
  voucherCode: z.string().trim().max(32).optional(),
  redeemLoyaltyReward: z.boolean().default(false),
  paymentProvider: z.enum(['stripe', 'vietqr', 'cash']).default('stripe'),
  items: z.array(orderItemInputSchema).min(1, 'Cart cannot be empty').max(30),
  idempotencyKey: z.string().min(6).max(128).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'delivering',
    'completed',
    'cancelled',
  ]),
  cancelReason: z.string().max(200).optional(),
});

export const toggleStockSchema = z.object({
  branchId: z.string().min(1),
  kind: z.enum(['product', 'ingredient', 'option']),
  targetId: z.string().min(1),
  soldOut: z.boolean(),
});

export const updateThemeSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  currency: z.enum(['USD', 'VND']).optional(),
  defaultLocale: z.enum(['en', 'vi']).optional(),
  taxRateBps: z.number().int().min(0).max(3000).optional(),
  tipPresets: z.array(z.number().int().min(0).max(50)).min(2).max(4).optional(),
  themeConfig: z
    .object({
      primaryHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      primaryHoverHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      surfaceHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      surfaceAltHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      accentHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      inkHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      borderRadiusPx: z.number().int().min(0).max(28).optional(),
      logoText: z.string().trim().min(1).max(28).optional(),
      taglineEn: z.string().trim().min(1).max(120).optional(),
      taglineVi: z.string().trim().min(1).max(120).optional(),
    })
    .optional(),
});

export const aiBaristaSchema = z.object({
  prompt: z.string().trim().min(2).max(280),
  branchId: z.string().min(1),
  locale: z.enum(['en', 'vi']).default('en'),
});

export const paymentWebhookSchema = z.object({
  eventId: z.string().min(4).max(128),
  provider: z.enum(['stripe', 'vietqr']),
  orderId: z.string().min(1),
  status: z.enum(['paid', 'failed', 'refunded']),
  amountMinor: z.number().int().nonnegative(),
  providerRef: z.string().min(2).max(128),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type ToggleStockInput = z.infer<typeof toggleStockSchema>;
export type UpdateThemeInput = z.infer<typeof updateThemeSchema>;
export type AiBaristaInput = z.infer<typeof aiBaristaSchema>;
export type PaymentWebhookInput = z.infer<typeof paymentWebhookSchema>;
