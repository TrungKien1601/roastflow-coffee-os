import crypto from 'node:crypto';
import {
  calculateOrderTotals,
  computeVoucherDiscount,
  convertFromUsdCents,
  validateModifierSelections,
  type AnalyticsSummary,
  type Branch,
  type BranchStockFlags,
  type Category,
  type CreateOrderInput,
  type LoyaltyAccount,
  type ModifierGroup,
  type Order,
  type OrderItemSnapshot,
  type OrderStatus,
  type PaymentWebhookInput,
  type PickupSlot,
  type Product,
  type Tenant,
  type ToggleStockInput,
  type UpdateThemeInput,
  type Voucher,
} from '@roastflow/shared';
import { getPaymentAdapter } from '../adapters/payment.js';
import type { RealtimeHub } from '../realtime/hub.js';
import {
  buildSeedBranches,
  buildSeedCategories,
  buildSeedLoyalty,
  buildSeedModifierGroups,
  buildSeedOrders,
  buildSeedPickupSlots,
  buildSeedProducts,
  buildSeedStockFlags,
  buildSeedTenant,
  buildSeedVouchers,
} from './seed-data.js';

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class DemoStore {
  private tenant!: Tenant;
  private branches!: Branch[];
  private categories!: Category[];
  private modifierGroups!: ModifierGroup[];
  private products!: Product[];
  private vouchers!: Voucher[];
  private pickupSlots!: PickupSlot[];
  private stockFlags!: Map<string, BranchStockFlags>;
  private orders!: Order[];
  private loyaltyAccounts!: Map<string, LoyaltyAccount>;
  private idempotencyOrderMap!: Map<string, string>;
  private webhookEvents!: Map<string, { provider: string; payloadHash: string; processedAtIso: string }>;
  private orderSeq = 2045;

  constructor(private readonly hub: RealtimeHub) {
    this.reset(false);
  }

  reset(broadcast = true): void {
    this.tenant = buildSeedTenant();
    this.branches = buildSeedBranches();
    this.categories = buildSeedCategories();
    this.modifierGroups = buildSeedModifierGroups();
    this.products = buildSeedProducts();
    this.vouchers = buildSeedVouchers();
    this.pickupSlots = buildSeedPickupSlots();
    this.stockFlags = new Map(buildSeedStockFlags().map((f) => [f.branchId, f]));
    this.orders = buildSeedOrders();
    this.loyaltyAccounts = new Map(buildSeedLoyalty().map((l) => [l.customerPhone, l]));
    this.idempotencyOrderMap = new Map();
    this.webhookEvents = new Map();
    this.orderSeq = 2045;

    if (broadcast) {
      this.hub.publish({
        type: 'demo.reset',
        tenantId: this.tenant.id,
        timestampIso: new Date().toISOString(),
        data: { ok: true },
      });
    }
  }

  getBootstrap(branchId?: string) {
    const activeBranch =
      this.branches.find((b) => b.id === branchId) ?? this.branches[0];
    const flags = this.getStockFlags(activeBranch.id);
    const enrichedProducts = this.products.map((product) => {
      const blockedByProduct = flags.soldOutProductIds.includes(product.id);
      const blockedByIngredient = product.ingredientKeys.some((k) =>
        flags.soldOutIngredientKeys.includes(k)
      );
      return {
        ...product,
        isAvailable: product.isAvailable && !blockedByProduct && !blockedByIngredient,
      };
    });
    const enrichedGroups = this.modifierGroups.map((group) => ({
      ...group,
      options: group.options.map((opt) => ({
        ...opt,
        isAvailable:
          opt.isAvailable &&
          !flags.soldOutOptionIds.includes(opt.id) &&
          !(opt.ingredientKey && flags.soldOutIngredientKeys.includes(opt.ingredientKey)),
      })),
    }));

    return {
      tenant: this.tenant,
      branches: this.branches,
      activeBranch,
      categories: this.categories,
      products: enrichedProducts,
      modifierGroups: enrichedGroups,
      stockFlags: flags,
      pickupSlots: this.pickupSlots.filter((s) => s.branchId === activeBranch.id),
      vouchers: this.vouchers.filter((v) => v.isActive),
    };
  }

  getTenant(): Tenant {
    return this.tenant;
  }

  getProducts(): Product[] {
    return this.products;
  }

  getStockFlags(branchId: string): BranchStockFlags {
    let flags = this.stockFlags.get(branchId);
    if (!flags) {
      flags = {
        branchId,
        soldOutProductIds: [],
        soldOutIngredientKeys: [],
        soldOutOptionIds: [],
      };
      this.stockFlags.set(branchId, flags);
    }
    return flags;
  }

  isProductSoldOut(branchId: string, product: Product): boolean {
    const flags = this.getStockFlags(branchId);
    return (
      !product.isAvailable ||
      flags.soldOutProductIds.includes(product.id) ||
      product.ingredientKeys.some((k) => flags.soldOutIngredientKeys.includes(k))
    );
  }

  listOrders(branchId?: string, status?: OrderStatus): Order[] {
    return this.orders
      .filter((o) => (!branchId || branchId === 'all' ? true : o.branchId === branchId))
      .filter((o) => (!status ? true : o.status === status))
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }

  getOrderByIdOrCode(idOrCode: string): Order | undefined {
    const normalized = idOrCode.trim().toLowerCase();
    return this.orders.find(
      (o) => o.id.toLowerCase() === normalized || o.orderCode.toLowerCase() === normalized
    );
  }

  /**
   * Authoritative server-side order creation.
   * Recomputes every price, modifier, discount, tax, and tip from catalog data.
   */
  createOrder(input: CreateOrderInput): Order {
    if (input.idempotencyKey) {
      const existingOrderId = this.idempotencyOrderMap.get(input.idempotencyKey);
      if (existingOrderId) {
        const existing = this.orders.find((o) => o.id === existingOrderId);
        if (existing) return existing;
      }
    }

    const branch = this.branches.find((b) => b.id === input.branchId);
    if (!branch) {
      throw new ApiError(404, 'BRANCH_NOT_FOUND', 'Selected branch does not exist');
    }
    if (!branch.isOpen) {
      throw new ApiError(409, 'BRANCH_CLOSED', 'This branch is currently closed');
    }

    if (input.orderType === 'delivery' && !input.deliveryAddress?.trim()) {
      throw new ApiError(400, 'MISSING_ADDRESS', 'Delivery address is required');
    }

    let slot: PickupSlot | undefined;
    if (input.orderType === 'pickup' && input.pickupSlotId) {
      slot = this.pickupSlots.find(
        (s) => s.id === input.pickupSlotId && s.branchId === branch.id
      );
      if (!slot) {
        throw new ApiError(404, 'SLOT_NOT_FOUND', 'Selected pickup time slot not found');
      }
      if (slot.reservedCount >= slot.capacity) {
        throw new ApiError(
          409,
          'SLOT_FULL',
          `Pickup slot ${slot.label} is full. Please choose another time.`
        );
      }
    }

    const flags = this.getStockFlags(branch.id);
    const currency = input.currency;
    const itemSnapshots: OrderItemSnapshot[] = [];
    const priceLines: Array<{
      unitPriceMinor: number;
      modifiersDeltaMinor: number;
      quantity: number;
    }> = [];

    for (const line of input.items) {
      const product = this.products.find((p) => p.id === line.productId);
      if (!product) {
        throw new ApiError(404, 'PRODUCT_NOT_FOUND', `Product not found: ${line.productId}`);
      }
      if (this.isProductSoldOut(branch.id, product)) {
        throw new ApiError(
          409,
          'ITEM_SOLD_OUT',
          `${product.nameEn} is currently sold out at ${branch.name}.`
        );
      }

      const productGroups = this.modifierGroups.filter((g) =>
        product.modifierGroupIds.includes(g.id)
      );
      const modValidation = validateModifierSelections(productGroups, line.selectedOptionIds);
      if (!modValidation.valid) {
        throw new ApiError(400, 'INVALID_MODIFIER', modValidation.error ?? 'Invalid modifiers');
      }

      const selectedSnapshots = line.selectedOptionIds.map((optId) => {
        const group = productGroups.find((g) => g.options.some((o) => o.id === optId))!;
        const opt = group.options.find((o) => o.id === optId)!;
        const optSoldOut =
          !opt.isAvailable ||
          flags.soldOutOptionIds.includes(opt.id) ||
          Boolean(opt.ingredientKey && flags.soldOutIngredientKeys.includes(opt.ingredientKey));
        if (optSoldOut) {
          throw new ApiError(
            409,
            'MODIFIER_SOLD_OUT',
            `${opt.nameEn} is temporarily out of stock at ${branch.name}.`
          );
        }
        return {
          optionId: opt.id,
          groupNameEn: group.nameEn,
          groupNameVi: group.nameVi,
          optionNameEn: opt.nameEn,
          optionNameVi: opt.nameVi,
          priceDeltaMinor: convertFromUsdCents(
            opt.priceDeltaUsdCents,
            currency,
            this.tenant.vndPerUsd
          ),
        };
      });

      const unitPriceMinor = convertFromUsdCents(
        product.basePriceUsdCents,
        currency,
        this.tenant.vndPerUsd
      );
      const modifiersDeltaMinor = selectedSnapshots.reduce(
        (sum, m) => sum + m.priceDeltaMinor,
        0
      );

      itemSnapshots.push({
        id: `oi-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        productNameEn: product.nameEn,
        productNameVi: product.nameVi,
        unitPriceMinor,
        quantity: line.quantity,
        note: line.note?.trim() || undefined,
        modifiers: selectedSnapshots,
      });

      priceLines.push({
        unitPriceMinor,
        modifiersDeltaMinor,
        quantity: line.quantity,
      });
    }

    const subtotalMinor = priceLines.reduce(
      (sum, l) => sum + (l.unitPriceMinor + l.modifiersDeltaMinor) * l.quantity,
      0
    );

    let discountMinor = 0;
    let appliedVoucher: Voucher | undefined;
    if (input.voucherCode?.trim()) {
      const code = input.voucherCode.trim().toUpperCase();
      const voucher = this.vouchers.find((v) => v.code.toUpperCase() === code);
      if (!voucher) {
        throw new ApiError(400, 'INVALID_VOUCHER', `Voucher code "${code}" not found.`);
      }
      const res = computeVoucherDiscount(voucher, subtotalMinor, currency, this.tenant.vndPerUsd);
      if (!res.valid) {
        throw new ApiError(409, 'VOUCHER_REJECTED', res.reason ?? 'Voucher cannot be applied.');
      }
      discountMinor = res.discountMinor;
      appliedVoucher = voucher;
    }

    let loyaltyRewardApplied = false;
    const loyalty = this.getOrCreateLoyalty(input.customerPhone, input.customerName);
    if (input.redeemLoyaltyReward) {
      if (loyalty.rewardsAvailable < 1) {
        throw new ApiError(409, 'NO_LOYALTY_REWARD', 'No free drink reward available yet.');
      }
      const cheapestUnit = Math.min(...itemSnapshots.map((i) => i.unitPriceMinor));
      discountMinor += cheapestUnit;
      loyaltyRewardApplied = true;
    }

    const shippingFeeMinor =
      input.orderType === 'delivery'
        ? convertFromUsdCents(350, currency, this.tenant.vndPerUsd)
        : 0;

    const totals = calculateOrderTotals({
      items: priceLines,
      discountMinor,
      taxRateBps: this.tenant.taxRateBps,
      tipPercent: input.tipPercent,
      shippingFeeMinor,
    });

    // Commit atomic mutations
    if (slot) {
      slot.reservedCount += 1;
      this.hub.publish({
        type: 'slot.updated',
        tenantId: this.tenant.id,
        branchId: branch.id,
        timestampIso: new Date().toISOString(),
        data: slot,
      });
    }
    if (appliedVoucher) {
      appliedVoucher.usedCount += 1;
    }
    if (loyaltyRewardApplied) {
      loyalty.rewardsAvailable -= 1;
    }

    const nowIso = new Date().toISOString();
    const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const orderCode = `RF-${this.orderSeq++}`;
    const adapter = getPaymentAdapter(input.paymentProvider);
    const intent = adapter.createIntent({
      orderCode,
      amountMinor: totals.totalMinor,
      currency,
    });

    const isCash = input.paymentProvider === 'cash';
    const order: Order = {
      id: orderId,
      orderCode,
      tenantId: this.tenant.id,
      branchId: branch.id,
      branchName: branch.name,
      orderType: input.orderType,
      tableCode: input.tableCode?.trim() || undefined,
      pickupSlotId: slot?.id,
      pickupSlotLabel: slot?.label,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerEmail: input.customerEmail?.trim() || undefined,
      deliveryAddress: input.deliveryAddress?.trim() || undefined,
      currency,
      subtotalMinor: totals.subtotalMinor,
      discountMinor: totals.discountMinor,
      taxMinor: totals.taxMinor,
      tipMinor: totals.tipMinor,
      shippingFeeMinor: totals.shippingFeeMinor,
      totalMinor: totals.totalMinor,
      voucherCode: appliedVoucher?.code,
      loyaltyRewardApplied,
      status: isCash ? 'confirmed' : 'pending',
      items: itemSnapshots,
      payment: {
        id: `pay-${crypto.randomUUID().slice(0, 8)}`,
        orderId,
        provider: input.paymentProvider,
        providerRef: intent.providerRef,
        amountMinor: totals.totalMinor,
        currency,
        status: 'pending',
        qrPayload: intent.qrPayload,
      },
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      confirmedAtIso: isCash ? nowIso : undefined,
      prepStartedAtIso: isCash ? nowIso : undefined,
    };

    this.orders.unshift(order);
    if (input.idempotencyKey) {
      this.idempotencyOrderMap.set(input.idempotencyKey, order.id);
    }

    this.hub.publish({
      type: 'order.created',
      tenantId: this.tenant.id,
      branchId: branch.id,
      timestampIso: nowIso,
      data: order,
    });

    return order;
  }

  /**
   * Idempotent webhook processor matching the Supabase `record_webhook_event` RPC semantics.
   */
  processPaymentWebhook(
    payload: PaymentWebhookInput,
    rawPayloadHash: string
  ): { duplicate: boolean; order: Order } {
    const order = this.orders.find((o) => o.id === payload.orderId);
    if (!order) {
      throw new ApiError(404, 'ORDER_NOT_FOUND', `Order not found: ${payload.orderId}`);
    }

    if (this.webhookEvents.has(payload.eventId)) {
      return { duplicate: true, order };
    }

    const nowIso = new Date().toISOString();
    this.webhookEvents.set(payload.eventId, {
      provider: payload.provider,
      payloadHash: rawPayloadHash,
      processedAtIso: nowIso,
    });

    order.payment.status = payload.status;
    order.payment.providerRef = payload.providerRef;
    if (payload.status === 'paid') {
      order.payment.paidAtIso = nowIso;
      if (order.status === 'pending') {
        order.status = 'confirmed';
        order.confirmedAtIso = nowIso;
        order.prepStartedAtIso = nowIso;
      }
      this.awardLoyaltyStamps(order);
    } else if (payload.status === 'failed' || payload.status === 'refunded') {
      order.status = 'cancelled';
      order.cancelReason = `Payment ${payload.status}`;
    }

    order.updatedAtIso = nowIso;

    this.hub.publish({
      type: 'order.updated',
      tenantId: this.tenant.id,
      branchId: order.branchId,
      timestampIso: nowIso,
      data: order,
    });

    return { duplicate: false, order };
  }

  updateOrderStatus(idOrCode: string, status: OrderStatus, cancelReason?: string): Order {
    const order = this.getOrderByIdOrCode(idOrCode);
    if (!order) {
      throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }

    const nowIso = new Date().toISOString();
    order.status = status;
    order.updatedAtIso = nowIso;
    if (cancelReason) order.cancelReason = cancelReason;
    if (status === 'confirmed' && !order.confirmedAtIso) {
      order.confirmedAtIso = nowIso;
      order.prepStartedAtIso = nowIso;
    }
    if (status === 'preparing' && !order.prepStartedAtIso) {
      order.prepStartedAtIso = nowIso;
    }
    if (status === 'ready') {
      order.readyAtIso = nowIso;
    }
    if (status === 'completed') {
      order.completedAtIso = nowIso;
      if (order.payment.provider === 'cash' && order.payment.status === 'pending') {
        order.payment.status = 'paid';
        order.payment.paidAtIso = nowIso;
        this.awardLoyaltyStamps(order);
      }
    }

    this.hub.publish({
      type: 'order.updated',
      tenantId: this.tenant.id,
      branchId: order.branchId,
      timestampIso: nowIso,
      data: order,
    });

    return order;
  }

  toggleStock(input: ToggleStockInput): BranchStockFlags {
    const flags = this.getStockFlags(input.branchId);
    const list =
      input.kind === 'product'
        ? flags.soldOutProductIds
        : input.kind === 'ingredient'
          ? flags.soldOutIngredientKeys
          : flags.soldOutOptionIds;

    const idx = list.indexOf(input.targetId);
    if (input.soldOut && idx === -1) {
      list.push(input.targetId);
    } else if (!input.soldOut && idx !== -1) {
      list.splice(idx, 1);
    }

    this.hub.publish({
      type: 'stock.updated',
      tenantId: this.tenant.id,
      branchId: input.branchId,
      timestampIso: new Date().toISOString(),
      data: flags,
    });

    return flags;
  }

  updateTenantTheme(input: UpdateThemeInput): Tenant {
    if (input.name) this.tenant.name = input.name;
    if (input.currency) {
      this.tenant.currency = input.currency;
      this.tenant.currencyExponent = input.currency === 'VND' ? 0 : 2;
    }
    if (input.defaultLocale) this.tenant.defaultLocale = input.defaultLocale;
    if (typeof input.taxRateBps === 'number') this.tenant.taxRateBps = input.taxRateBps;
    if (input.tipPresets) this.tenant.tipPresets = input.tipPresets;
    if (input.themeConfig) {
      this.tenant.themeConfig = {
        ...this.tenant.themeConfig,
        ...input.themeConfig,
      };
    }

    this.hub.publish({
      type: 'tenant.updated',
      tenantId: this.tenant.id,
      timestampIso: new Date().toISOString(),
      data: this.tenant,
    });

    return this.tenant;
  }

  getLoyalty(phone: string): LoyaltyAccount {
    return this.getOrCreateLoyalty(phone, 'Valued Guest');
  }

  private getOrCreateLoyalty(phone: string, name: string): LoyaltyAccount {
    const cleanPhone = phone.trim();
    let acc = this.loyaltyAccounts.get(cleanPhone);
    if (!acc) {
      acc = {
        customerPhone: cleanPhone,
        customerName: name.trim() || 'Guest',
        stamps: 0,
        targetStamps: this.tenant.loyaltyTargetStamps,
        rewardsAvailable: 0,
        lifetimeOrders: 0,
        lifetimeSpendUsdCents: 0,
      };
      this.loyaltyAccounts.set(cleanPhone, acc);
    }
    return acc;
  }

  private awardLoyaltyStamps(order: Order): void {
    const acc = this.getOrCreateLoyalty(order.customerPhone, order.customerName);
    const drinkQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
    const usdEquivalent =
      order.currency === 'USD'
        ? order.totalMinor
        : Math.round((order.totalMinor / this.tenant.vndPerUsd) * 100);

    acc.lifetimeOrders += 1;
    acc.lifetimeSpendUsdCents += usdEquivalent;
    acc.stamps += drinkQty;
    while (acc.stamps >= acc.targetStamps) {
      acc.stamps -= acc.targetStamps;
      acc.rewardsAvailable += 1;
    }
  }

  getAnalytics(branchId: string = 'all'): AnalyticsSummary {
    const filtered = this.orders.filter((o) =>
      branchId === 'all' ? true : o.branchId === branchId
    );
    const nonCancelled = filtered.filter((o) => o.status !== 'cancelled');
    const completed = filtered.filter((o) => o.status === 'completed');
    const cancelled = filtered.filter((o) => o.status === 'cancelled');

    const toUsdCents = (o: Order) =>
      o.currency === 'USD'
        ? o.totalMinor
        : Math.round((o.totalMinor / this.tenant.vndPerUsd) * 100);

    const grossRevenueUsdCents = nonCancelled.reduce((sum, o) => sum + toUsdCents(o), 0);
    const averageOrderValueUsdCents = nonCancelled.length
      ? Math.round(grossRevenueUsdCents / nonCancelled.length)
      : 0;

    const prodMap = new Map<
      string,
      { productId: string; nameEn: string; nameVi: string; count: number; revenueUsdCents: number }
    >();
    const modMap = new Map<string, number>();
    const customerCounts = new Map<string, number>();

    for (const o of nonCancelled) {
      customerCounts.set(o.customerPhone, (customerCounts.get(o.customerPhone) ?? 0) + 1);
      for (const item of o.items) {
        const unitUsd =
          o.currency === 'USD'
            ? item.unitPriceMinor
            : Math.round((item.unitPriceMinor / this.tenant.vndPerUsd) * 100);
        const existing = prodMap.get(item.productId) ?? {
          productId: item.productId,
          nameEn: item.productNameEn,
          nameVi: item.productNameVi,
          count: 0,
          revenueUsdCents: 0,
        };
        existing.count += item.quantity;
        existing.revenueUsdCents += unitUsd * item.quantity;
        prodMap.set(item.productId, existing);

        for (const m of item.modifiers) {
          modMap.set(m.optionNameEn, (modMap.get(m.optionNameEn) ?? 0) + item.quantity);
        }
      }
    }

    const repeatCount = [...customerCounts.values()].filter((c) => c > 1).length;
    const repeatCustomerRatePct = customerCounts.size
      ? Math.round((repeatCount / customerCounts.size) * 100)
      : 0;

    // Combine realistic cafe peak-hour baseline with live orders
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const hours = ['7a', '8a', '9a', '10a', '11a', '12p', '1p', '2p', '3p', '4p', '5p', '6p'];
    const baseline = [
      [8, 19, 24, 15, 9, 11, 13, 12, 8, 5, 4, 2],
      [10, 22, 26, 17, 10, 12, 14, 13, 9, 6, 4, 2],
      [11, 24, 29, 18, 11, 13, 15, 14, 10, 7, 5, 3],
      [10, 23, 27, 19, 12, 14, 16, 14, 11, 8, 6, 3],
      [12, 26, 31, 21, 14, 17, 18, 16, 13, 10, 8, 5],
      [7, 16, 28, 34, 30, 25, 22, 19, 15, 11, 7, 4],
      [6, 14, 25, 31, 28, 22, 19, 16, 12, 8, 5, 3],
    ];
    const scale = branchId === 'all' ? 1 : 0.6;
    const matrix = baseline.map((row, dIdx) =>
      row.map((val, hIdx) =>
        Math.round(val * scale) + (dIdx === new Date().getDay() && hIdx === 2 ? Math.max(0, nonCancelled.length - 12) : 0)
      )
    );

    return {
      branchId,
      totalOrders: filtered.length,
      completedOrders: completed.length,
      cancelledOrders: cancelled.length,
      grossRevenueUsdCents,
      averageOrderValueUsdCents,
      avgPrepMinutes: 2.9,
      repeatCustomerRatePct,
      topProducts: [...prodMap.values()].sort((a, b) => b.count - a.count).slice(0, 5),
      topModifiers: [...modMap.entries()]
        .map(([nameEn, count]) => ({ nameEn, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      peakHourHeatmap: { days, hours, matrix },
    };
  }

  exportOrdersCsv(branchId: string = 'all'): string {
    const rows = this.listOrders(branchId);
    const header = [
      'order_code',
      'branch',
      'order_type',
      'status',
      'customer_name',
      'currency',
      'subtotal_minor',
      'discount_minor',
      'tax_minor',
      'tip_minor',
      'total_minor',
      'payment_provider',
      'payment_status',
      'created_at',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return [
      header.join(','),
      ...rows.map((o) =>
        [
          o.orderCode,
          o.branchName,
          o.orderType,
          o.status,
          o.customerName,
          o.currency,
          o.subtotalMinor,
          o.discountMinor,
          o.taxMinor,
          o.tipMinor,
          o.totalMinor,
          o.payment.provider,
          o.payment.status,
          o.createdAtIso,
        ]
          .map(esc)
          .join(',')
      ),
    ].join('\n');
  }
}
