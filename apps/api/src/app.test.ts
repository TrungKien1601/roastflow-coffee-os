import { beforeEach, describe, expect, it } from 'vitest';
import { buildApp, type AppContext } from './build-app.js';
import { signWebhookPayload } from './adapters/payment.js';
import { BRANCH_DTLA_ID } from './store/seed-data.js';

describe('RoastFlow API integration', () => {
  let ctx: AppContext;

  beforeEach(async () => {
    ctx = await buildApp();
  });

  it('ignores client-tampered prices and recalculates exact server-side totals', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      payload: {
        branchId: BRANCH_DTLA_ID,
        orderType: 'pickup',
        customerName: 'Alex Tester',
        customerPhone: '+15559991',
        currency: 'USD',
        tipPercent: 10,
        paymentProvider: 'stripe',
        // Attacker attempts to sneak bogus price/total fields
        totalMinor: 1,
        items: [
          {
            productId: 'prod-iced-oat-latte',
            quantity: 1,
            selectedOptionIds: ['opt-size-16', 'opt-milk-oat', 'opt-sweet-50'],
            unitPriceMinor: 1,
          },
        ],
      },
    });

    expect(res.statusCode).toBe(201);
    const { order } = res.json();
    // 575 base + 95 large + 85 oat = 755 subtotal
    expect(order.subtotalMinor).toBe(755);
    expect(order.taxMinor).toBe(Math.round((755 * 825) / 10000));
    expect(order.tipMinor).toBe(Math.round((755 * 10) / 100));
    expect(order.totalMinor).toBe(755 + order.taxMinor + order.tipMinor);
    expect(order.status).toBe('pending');
  });

  it('blocks checkout with 409 when an ingredient is 86\'d live', async () => {
    const toggle = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/stock/toggle',
      payload: {
        branchId: BRANCH_DTLA_ID,
        kind: 'ingredient',
        targetId: 'oat_milk',
        soldOut: true,
      },
    });
    expect(toggle.statusCode).toBe(200);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      payload: {
        branchId: BRANCH_DTLA_ID,
        orderType: 'pickup',
        customerName: 'Jamie',
        customerPhone: '+15559992',
        currency: 'USD',
        tipPercent: 0,
        paymentProvider: 'cash',
        items: [
          {
            productId: 'prod-iced-oat-latte',
            quantity: 1,
            selectedOptionIds: ['opt-size-12', 'opt-milk-oat', 'opt-sweet-50'],
          },
        ],
      },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json().error).toBe('ITEM_SOLD_OUT');
  });

  it('rejects unsigned webhooks with 401 and handles valid HMAC webhooks idempotently', async () => {
    const createRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      payload: {
        branchId: BRANCH_DTLA_ID,
        orderType: 'pickup',
        customerName: 'Maya Chen',
        customerPhone: '+15550199',
        currency: 'USD',
        tipPercent: 15,
        paymentProvider: 'stripe',
        items: [
          {
            productId: 'prod-butter-croissant',
            quantity: 1,
            selectedOptionIds: [],
          },
        ],
      },
    });
    const orderId = createRes.json().order.id;

    const webhookPayload = {
      eventId: 'evt_idem_test_1',
      provider: 'stripe',
      orderId,
      status: 'paid',
      amountMinor: createRes.json().order.totalMinor,
      providerRef: 'pi_test_123',
    };
    const raw = JSON.stringify(webhookPayload);

    const badSig = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/payment',
      headers: { 'content-type': 'application/json', 'x-roastflow-signature': 'deadbeef' },
      payload: raw,
    });
    expect(badSig.statusCode).toBe(401);

    const sig = signWebhookPayload(raw);
    const first = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/payment',
      headers: { 'content-type': 'application/json', 'x-roastflow-signature': sig },
      payload: raw,
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().duplicate).toBe(false);
    expect(first.json().order.status).toBe('confirmed');
    expect(first.json().order.payment.status).toBe('paid');

    // Maya started at 8/9 stamps -> 1 croissant triggers 9/9 -> 1 reward!
    const loyaltyRes = await ctx.app.inject({
      method: 'GET',
      url: '/api/v1/loyalty/%2B15550199',
    });
    expect(loyaltyRes.json().loyalty.rewardsAvailable).toBe(1);

    // Replay exact same webhook event -> must be marked duplicate and NOT grant another reward
    const second = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/payment',
      headers: { 'content-type': 'application/json', 'x-roastflow-signature': sig },
      payload: raw,
    });
    expect(second.statusCode).toBe(200);
    expect(second.json().duplicate).toBe(true);

    const loyaltyAfterReplay = await ctx.app.inject({
      method: 'GET',
      url: '/api/v1/loyalty/%2B15550199',
    });
    expect(loyaltyAfterReplay.json().loyalty.rewardsAvailable).toBe(1);
  });

  it('prevents overbooking a pickup slot past capacity', async () => {
    const boot = (await ctx.app.inject({ method: 'GET', url: `/api/v1/bootstrap?branchId=${BRANCH_DTLA_ID}` })).json();
    // Rush slot starts at capacity - 1 (5 / 6 reserved)
    const rushSlot = boot.pickupSlots[1];

    const first = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      payload: {
        branchId: BRANCH_DTLA_ID,
        orderType: 'pickup',
        pickupSlotId: rushSlot.id,
        customerName: 'Slot One',
        customerPhone: '+15551111',
        currency: 'USD',
        tipPercent: 0,
        paymentProvider: 'cash',
        items: [{ productId: 'prod-butter-croissant', quantity: 1, selectedOptionIds: [] }],
      },
    });
    expect(first.statusCode).toBe(201);

    const second = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      payload: {
        branchId: BRANCH_DTLA_ID,
        orderType: 'pickup',
        pickupSlotId: rushSlot.id,
        customerName: 'Slot Two',
        customerPhone: '+15551112',
        currency: 'USD',
        tipPercent: 0,
        paymentProvider: 'cash',
        items: [{ productId: 'prod-butter-croissant', quantity: 1, selectedOptionIds: [] }],
      },
    });
    expect(second.statusCode).toBe(409);
    expect(second.json().error).toBe('SLOT_FULL');
  });

  it('filters dairy items in AI Barista recommendations and exports valid CSV', async () => {
    const aiRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/ai-barista',
      payload: {
        prompt: 'I feel sleepy and need something iced and dairy-free',
        branchId: BRANCH_DTLA_ID,
        locale: 'en',
      },
    });
    expect(aiRes.statusCode).toBe(200);
    const { recommendations } = aiRes.json();
    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations.some((r: { productId: string }) => r.productId === 'prod-cold-brew-orange')).toBe(true);

    const csvRes = await ctx.app.inject({
      method: 'GET',
      url: '/api/v1/analytics/export.csv',
    });
    expect(csvRes.statusCode).toBe(200);
    expect(csvRes.body).toContain('order_code,branch,order_type');
  });
});
