export type Role = 'super_admin' | 'manager' | 'barista' | 'customer';
export type Locale = 'en' | 'vi';
export type CurrencyCode = 'USD' | 'VND';
export type OrderType = 'pickup' | 'dine_in' | 'delivery';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'completed'
  | 'cancelled';
export type PaymentProvider = 'stripe' | 'vietqr' | 'cash';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface TenantThemeConfig {
  primaryHex: string;
  primaryHoverHex: string;
  surfaceHex: string;
  surfaceAltHex: string;
  accentHex: string;
  inkHex: string;
  borderRadiusPx: number;
  logoText: string;
  taglineEn: string;
  taglineVi: string;
}

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  defaultLocale: Locale;
  currency: CurrencyCode;
  currencyExponent: 0 | 2;
  /** Exchange rate relative to USD cents base for live currency switch demo (e.g., 1 USD = 25000 VND). */
  vndPerUsd: number;
  taxRateBps: number;
  tipPresets: number[];
  loyaltyTargetStamps: number;
  isDemo: boolean;
  themeConfig: TenantThemeConfig;
}

export interface Branch {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  address: string;
  timezone: string;
  hoursLabel: string;
  maxOrdersPerSlot: number;
  isOpen: boolean;
}

export interface Category {
  id: string;
  tenantId: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ModifierOption {
  id: string;
  groupId: string;
  nameEn: string;
  nameVi: string;
  priceDeltaUsdCents: number;
  ingredientKey?: string;
  isDefault?: boolean;
  isAvailable: boolean;
  caloriesDelta?: number;
}

export interface ModifierGroup {
  id: string;
  tenantId: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  minSelect: number;
  maxSelect: number;
  options: ModifierOption[];
}

export interface Product {
  id: string;
  tenantId: string;
  categoryId: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  descriptionEn: string;
  descriptionVi: string;
  basePriceUsdCents: number;
  imageUrl: string;
  calories: number;
  caffeineMg: number;
  allergens: string[];
  flavorTags: string[];
  pairedProductIds: string[];
  modifierGroupIds: string[];
  ingredientKeys: string[];
  isFeatured: boolean;
  isAvailable: boolean;
}

export interface BranchStockFlags {
  branchId: string;
  soldOutProductIds: string[];
  soldOutIngredientKeys: string[];
  soldOutOptionIds: string[];
}

export interface PickupSlot {
  id: string;
  branchId: string;
  slotStartIso: string;
  label: string;
  reservedCount: number;
  capacity: number;
}

export interface Voucher {
  id: string;
  tenantId: string;
  code: string;
  descriptionEn: string;
  descriptionVi: string;
  discountType: 'percent' | 'fixed_usd_cents';
  discountValue: number;
  minOrderUsdCents: number;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
}

export interface OrderItemModifierSnapshot {
  optionId: string;
  groupNameEn: string;
  groupNameVi: string;
  optionNameEn: string;
  optionNameVi: string;
  priceDeltaMinor: number;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  productNameEn: string;
  productNameVi: string;
  unitPriceMinor: number;
  quantity: number;
  note?: string;
  modifiers: OrderItemModifierSnapshot[];
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: PaymentProvider;
  providerRef: string;
  amountMinor: number;
  currency: CurrencyCode;
  status: PaymentStatus;
  paidAtIso?: string;
  qrPayload?: string;
}

export interface Order {
  id: string;
  orderCode: string;
  tenantId: string;
  branchId: string;
  branchName: string;
  orderType: OrderType;
  tableCode?: string;
  pickupSlotId?: string;
  pickupSlotLabel?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress?: string;
  currency: CurrencyCode;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  tipMinor: number;
  shippingFeeMinor: number;
  totalMinor: number;
  voucherCode?: string;
  loyaltyRewardApplied: boolean;
  status: OrderStatus;
  cancelReason?: string;
  items: OrderItemSnapshot[];
  payment: PaymentRecord;
  createdAtIso: string;
  updatedAtIso: string;
  confirmedAtIso?: string;
  readyAtIso?: string;
  completedAtIso?: string;
  /** Used for SLA timer demonstration on pre-seeded active orders. */
  prepStartedAtIso?: string;
}

export interface LoyaltyAccount {
  customerPhone: string;
  customerName: string;
  stamps: number;
  targetStamps: number;
  rewardsAvailable: number;
  lifetimeOrders: number;
  lifetimeSpendUsdCents: number;
}

export interface AnalyticsSummary {
  branchId: string | 'all';
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  grossRevenueUsdCents: number;
  averageOrderValueUsdCents: number;
  avgPrepMinutes: number;
  repeatCustomerRatePct: number;
  topProducts: Array<{
    productId: string;
    nameEn: string;
    nameVi: string;
    count: number;
    revenueUsdCents: number;
  }>;
  topModifiers: Array<{
    nameEn: string;
    count: number;
  }>;
  /** Matrix [dayIndex 0..6 (Mon..Sun)][hourSlot 0..11 (7am..6pm)] = order count. */
  peakHourHeatmap: {
    days: string[];
    hours: string[];
    matrix: number[][];
  };
}

export interface RealtimeEventPayload {
  type:
    | 'order.created'
    | 'order.updated'
    | 'stock.updated'
    | 'tenant.updated'
    | 'slot.updated'
    | 'demo.reset';
  tenantId: string;
  branchId?: string;
  timestampIso: string;
  data: unknown;
}

export interface AiRecommendationItem {
  productId: string;
  reasonEn: string;
  reasonVi: string;
  recommendedModifiers: string[];
  matchScore: number;
}

export interface AiBaristaResponse {
  mode: 'llm' | 'rule_engine';
  summaryEn: string;
  summaryVi: string;
  recommendations: AiRecommendationItem[];
}
