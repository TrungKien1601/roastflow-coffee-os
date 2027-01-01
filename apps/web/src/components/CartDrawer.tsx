'use client';

import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Minus, Plus, RefreshCw, ShieldCheck, X } from 'lucide-react';
import {
  calculateOrderTotals,
  computeVoucherDiscount,
  convertFromUsdCents,
  formatMoney,
  type LoyaltyAccount,
  type Order,
  type OrderType,
  type PaymentProvider,
} from '@roastflow/shared';
import { api } from '@/lib/api';
import { useApp } from './AppProvider';
import { t } from '@/lib/i18n';

export function CartDrawer() {
  const {
    tenant,
    activeBranch,
    products,
    modifierGroups,
    pickupSlots,
    vouchers,
    cart,
    cartOpen,
    locale,
    currency,
    lastOrder,
    setCartOpen,
    setLastOrder,
    addToCart,
    updateCartQty,
    clearCart,
    refreshAll,
    notify,
  } = useApp();
  const dict = t(locale);

  const [orderType, setOrderType] = useState<OrderType>('pickup');
  const [tableCode, setTableCode] = useState('T-04');
  const [address, setAddress] = useState('');
  const [pickupSlotId, setPickupSlotId] = useState('');
  const [customerName, setCustomerName] = useState('Maya Chen');
  const [customerPhone, setCustomerPhone] = useState('+15550199');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(null);
  const [tipPercent, setTipPercent] = useState(15);
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>('stripe');
  const [redeemReward, setRedeemReward] = useState(false);
  const [loyalty, setLoyalty] = useState<LoyaltyAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activePaymentOrder, setActivePaymentOrder] = useState<Order | null>(null);
  const [lastWebhookEventId, setLastWebhookEventId] = useState<string | null>(null);
  const [webhookStatusNote, setWebhookStatusNote] = useState<string | null>(null);

  // Sync pickup slot default
  useEffect(() => {
    const firstAvailable = pickupSlots.find((s) => s.reservedCount < s.capacity);
    if (firstAvailable && (!pickupSlotId || !pickupSlots.some((s) => s.id === pickupSlotId))) {
      setPickupSlotId(firstAvailable.id);
    }
  }, [pickupSlots, pickupSlotId]);

  // Pre-fill table from QR URL (?table=04)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qTable = new URLSearchParams(window.location.search).get('table');
      if (qTable) {
        setOrderType('dine_in');
        setTableCode(qTable);
      }
    }
  }, []);

  // Load loyalty punch card
  useEffect(() => {
    if (!cartOpen || customerPhone.trim().length < 6) return;
    api
      .getLoyalty(customerPhone.trim())
      .then((res) => setLoyalty(res.loyalty))
      .catch(() => setLoyalty(null));
  }, [cartOpen, customerPhone]);

  // Sync payment modal state with realtime order updates
  useEffect(() => {
    if (activePaymentOrder && lastOrder && lastOrder.id === activePaymentOrder.id) {
      setActivePaymentOrder(lastOrder);
    }
  }, [activePaymentOrder, lastOrder]);

  const enrichedCart = useMemo(() => {
    if (!tenant) return [];
    return cart
      .map((line) => {
        const product = products.find((p) => p.id === line.productId);
        if (!product) return null;
        const unitMinor = convertFromUsdCents(product.basePriceUsdCents, currency, tenant.vndPerUsd);
        const modOpts = line.selectedOptionIds
          .map((id) => modifierGroups.flatMap((g) => g.options).find((o) => o.id === id))
          .filter((x): x is NonNullable<typeof x> => Boolean(x));
        const modDeltaMinor = modOpts.reduce(
          (sum, o) => sum + convertFromUsdCents(o.priceDeltaUsdCents, currency, tenant.vndPerUsd),
          0
        );
        return {
          ...line,
          product,
          unitMinor,
          modDeltaMinor,
          modNames: modOpts.map((o) => (locale === 'vi' ? o.nameVi : o.nameEn)),
          lineMinor: (unitMinor + modDeltaMinor) * line.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [cart, products, modifierGroups, currency, tenant, locale]);

  if (!cartOpen || !tenant || !activeBranch) return null;

  const subtotalMinor = enrichedCart.reduce((sum, l) => sum + l.lineMinor, 0);
  const voucherObj = appliedVoucherCode
    ? vouchers.find((v) => v.code.toUpperCase() === appliedVoucherCode.toUpperCase())
    : undefined;
  const voucherCalc = voucherObj
    ? computeVoucherDiscount(voucherObj, subtotalMinor, currency, tenant.vndPerUsd)
    : { valid: false, discountMinor: 0 };

  const rewardDiscountMinor =
    redeemReward && loyalty && loyalty.rewardsAvailable > 0 && enrichedCart.length > 0
      ? Math.min(...enrichedCart.map((l) => l.unitMinor))
      : 0;

  const shippingFeeMinor =
    orderType === 'delivery'
      ? convertFromUsdCents(350, currency, tenant.vndPerUsd)
      : 0;

  const totals = calculateOrderTotals({
    items: enrichedCart.map((l) => ({
      unitPriceMinor: l.unitMinor,
      modifiersDeltaMinor: l.modDeltaMinor,
      quantity: l.quantity,
    })),
    discountMinor: voucherCalc.discountMinor + rewardDiscountMinor,
    taxRateBps: tenant.taxRateBps,
    tipPercent,
    shippingFeeMinor,
  });

  const upsellItems = products.filter(
    (p) => p.isAvailable && p.categoryId === 'cat-bakery' && !cart.some((l) => l.productId === p.id)
  );

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setWebhookStatusNote(null);
    try {
      const idempotencyKey = `web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await api.createOrder({
        branchId: activeBranch.id,
        orderType,
        tableCode: orderType === 'dine_in' ? tableCode : undefined,
        pickupSlotId: orderType === 'pickup' ? pickupSlotId : undefined,
        customerName,
        customerPhone,
        deliveryAddress: orderType === 'delivery' ? address : undefined,
        currency,
        tipPercent,
        voucherCode: appliedVoucherCode ?? undefined,
        redeemLoyaltyReward: redeemReward,
        paymentProvider,
        idempotencyKey,
        items: cart.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          selectedOptionIds: l.selectedOptionIds,
          note: l.note || undefined,
        })),
      });
      setLastOrder(res.order);
      setActivePaymentOrder(res.order);
      setLastWebhookEventId(`evt_demo_${res.order.id}`);
      clearCart();
      setAppliedVoucherCode(null);
      setRedeemReward(false);
      await refreshAll(activeBranch.id);
      notify(`${dict.paymentModal.orderCode} ${res.order.orderCode} created!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateWebhook = async (replay = false) => {
    if (!activePaymentOrder) return;
    try {
      const eventId = replay && lastWebhookEventId
        ? lastWebhookEventId
        : lastWebhookEventId ?? `evt_demo_${activePaymentOrder.id}`;
      const res = await api.simulateWebhook(activePaymentOrder.id, eventId, 'paid');
      setActivePaymentOrder(res.order);
      setLastOrder(res.order);
      if (res.duplicate) {
        setWebhookStatusNote(dict.paymentModal.replaySuccess);
      } else {
        setWebhookStatusNote(dict.paymentModal.paidSuccess);
      }
      const lRes = await api.getLoyalty(res.order.customerPhone);
      setLoyalty(lRes.loyalty);
    } catch (err) {
      setWebhookStatusNote(err instanceof Error ? err.message : 'Webhook failed');
    }
  };

  const statusSteps = ['pending', 'confirmed', 'preparing', 'ready', 'completed'] as const;
  const currentStepIdx = activePaymentOrder
    ? Math.max(0, statusSteps.indexOf(activePaymentOrder.status as (typeof statusSteps)[number]))
    : 0;

  return (
    <div
      className="backdrop backdrop-drawer"
      role="dialog"
      aria-modal="true"
      aria-label={dict.cart.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) setCartOpen(false);
      }}
    >
      <div className="drawer-card">
        <div className="modal-header">
          <h2 className="font-display" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 500 }}>
            {activePaymentOrder ? dict.paymentModal.title : dict.cart.title}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Close bag"
            onClick={() => setCartOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        {activePaymentOrder ? (
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="panel" style={{ background: 'var(--brand-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>{dict.paymentModal.orderCode}</div>
                  <div className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                    {activePaymentOrder.orderCode}
                  </div>
                </div>
                <span className={`badge ${activePaymentOrder.payment.status === 'paid' ? 'badge-matcha' : 'badge-amber'}`}>
                  {activePaymentOrder.payment.status.toUpperCase()}
                </span>
              </div>
              <div style={{ marginTop: 10, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                {activePaymentOrder.branchName} ·{' '}
                <strong className="tabular">
                  {formatMoney(activePaymentOrder.totalMinor, activePaymentOrder.currency)}
                </strong>
              </div>
            </div>

            {activePaymentOrder.payment.provider === 'vietqr' && activePaymentOrder.payment.qrPayload && (
              <div className="panel" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: 8 }}>VietQR Payload Preview</div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: '0.72rem',
                    background: 'var(--brand-surface)',
                    padding: 10,
                    borderRadius: 8,
                    wordBreak: 'break-all',
                    border: '1px dashed var(--line-strong)',
                  }}
                >
                  {activePaymentOrder.payment.qrPayload}
                </div>
              </div>
            )}

            {activePaymentOrder.payment.provider !== 'cash' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activePaymentOrder.payment.status !== 'paid' ? (
                  <button
                    type="button"
                    id="simulate-webhook-pay"
                    className="btn btn-matcha"
                    onClick={() => void handleSimulateWebhook(false)}
                  >
                    <ShieldCheck size={16} />
                    {dict.paymentModal.simulatePay}
                  </button>
                ) : (
                  <button
                    type="button"
                    id="simulate-webhook-replay"
                    className="btn btn-outline btn-sm"
                    onClick={() => void handleSimulateWebhook(true)}
                  >
                    <RefreshCw size={14} />
                    {dict.paymentModal.testReplay}
                  </button>
                )}
                {webhookStatusNote && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--matcha)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={15} />
                    {webhookStatusNote}
                  </div>
                )}
              </div>
            )}

            <div className="panel">
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 10 }}>
                {dict.paymentModal.viewStatus}
              </div>
              {statusSteps.map((st, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div
                    key={st}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '6px 0',
                      color: done ? 'var(--matcha)' : 'var(--ink-subtle)',
                      fontWeight: done ? 600 : 400,
                      fontSize: '0.86rem',
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: done ? 'var(--matcha)' : 'var(--line-strong)',
                      }}
                    />
                    <span>{dict.paymentModal.statuses[st]}</span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setActivePaymentOrder(null);
                setWebhookStatusNote(null);
                setCartOpen(false);
              }}
            >
              {dict.paymentModal.newOrder}
            </button>
          </div>
        ) : enrichedCart.length === 0 ? (
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 10 }}>
            <h3 className="font-display" style={{ margin: 0 }}>{dict.cart.emptyTitle}</h3>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)', maxWidth: 280 }}>
              {dict.cart.emptySub}
            </p>
            <button type="button" className="btn btn-primary" style={{ marginTop: 8 }} onClick={() => setCartOpen(false)}>
              {dict.cart.browse}
            </button>
          </div>
        ) : (
          <>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Line items */}
              <div>
                {enrichedCart.map((line) => (
                  <div key={line.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: '0.9rem' }}>
                        {locale === 'vi' ? line.product.nameVi : line.product.nameEn}
                      </strong>
                      {line.modNames.length > 0 && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                          {line.modNames.join(' · ')}
                        </div>
                      )}
                      {line.note && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--brand-accent)', marginTop: 2 }}>
                          “{line.note}”
                        </div>
                      )}
                      <div className="tabular" style={{ fontSize: '0.84rem', fontWeight: 600, marginTop: 4 }}>
                        {formatMoney(line.lineMinor, currency)}
                      </div>
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, border: '1px solid var(--line-strong)', borderRadius: 999, padding: '0 4px' }}>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => updateCartQty(line.key, -1)}>
                        <Minus size={13} />
                      </button>
                      <span className="tabular" style={{ minWidth: 16, textAlign: 'center', fontSize: '0.84rem', fontWeight: 700 }}>{line.quantity}</span>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => updateCartQty(line.key, 1)}>
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Upsell pairing strip */}
              {upsellItems.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-subtle)', marginBottom: 8 }}>
                    {dict.cart.upsell}
                  </div>
                  <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                    {upsellItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="chip"
                        onClick={() => addToCart(item.id, [], 1, '')}
                      >
                        + {locale === 'vi' ? item.nameVi : item.nameEn} ·{' '}
                        {formatMoney(convertFromUsdCents(item.basePriceUsdCents, currency, tenant.vndPerUsd), currency)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Fulfillment */}
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>{dict.cart.fulfillment}</div>
                <div className="seg-toggle" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {(['pickup', 'dine_in', 'delivery'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={orderType === type ? 'active' : ''}
                      onClick={() => setOrderType(type)}
                    >
                      {type === 'pickup' ? dict.cart.pickup : type === 'dine_in' ? dict.cart.dineIn : dict.cart.delivery}
                    </button>
                  ))}
                </div>

                {orderType === 'pickup' && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 6 }}>
                      {dict.cart.pickupSlot}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                      {pickupSlots.map((slot) => {
                        const left = slot.capacity - slot.reservedCount;
                        const full = left <= 0;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={full}
                            className={`mod-option ${pickupSlotId === slot.id ? 'selected' : ''}`}
                            style={{ flexDirection: 'column', gap: 2, padding: '7px 6px', marginBottom: 0, textAlign: 'center', alignItems: 'center' }}
                            onClick={() => setPickupSlotId(slot.id)}
                          >
                            <span style={{ fontSize: '0.78rem' }}>{slot.label}</span>
                            <span style={{ fontSize: '0.68rem', color: left <= 1 ? 'var(--danger)' : 'var(--ink-subtle)' }}>
                              {full ? dict.cart.slotFull : `${left} ${dict.cart.slotLeft}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {orderType === 'dine_in' && (
                  <input
                    className="input"
                    style={{ marginTop: 10 }}
                    placeholder={dict.cart.tableCode}
                    value={tableCode}
                    onChange={(e) => setTableCode(e.target.value)}
                  />
                )}

                {orderType === 'delivery' && (
                  <input
                    className="input"
                    style={{ marginTop: 10 }}
                    placeholder={dict.cart.deliveryAddress}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                )}
              </div>

              {/* Guest details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.cart.name}</label>
                  <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.cart.phone}</label>
                  <input className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
                </div>
              </div>

              {/* Loyalty card */}
              {loyalty && (
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--brand-surface)', border: '1px solid var(--line)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <Award size={14} color="var(--brand-accent)" />
                      {dict.cart.loyaltyTitle}
                    </span>
                    <span className="tabular">{loyalty.stamps}/{loyalty.targetStamps}</span>
                  </div>
                  <div className="stamp-grid">
                    {Array.from({ length: loyalty.targetStamps }).map((_, idx) => (
                      <div key={idx} className={`stamp-dot ${idx < loyalty.stamps ? 'filled' : ''}`}>
                        {idx < loyalty.stamps ? '✓' : idx + 1}
                      </div>
                    ))}
                  </div>
                  {loyalty.rewardsAvailable > 0 ? (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--matcha)' }}>
                      <input type="checkbox" checked={redeemReward} onChange={(e) => setRedeemReward(e.target.checked)} />
                      {dict.cart.freeRewardReady} ({dict.cart.applyReward})
                    </label>
                  ) : (
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {loyalty.targetStamps - loyalty.stamps} {dict.cart.stampsAway}
                    </div>
                  )}
                </div>
              )}

              {/* Promo Code */}
              <div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    placeholder={dict.cart.voucher}
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setAppliedVoucherCode(voucherInput.trim() || null)}
                  >
                    {dict.cart.apply}
                  </button>
                </div>
                <div className="chip-row" style={{ marginTop: 6 }}>
                  {vouchers.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setVoucherInput(v.code);
                        setAppliedVoucherCode(v.code);
                      }}
                    >
                      {v.code} · {locale === 'vi' ? v.descriptionVi : v.descriptionEn}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tips */}
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>{dict.cart.tip}</div>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${tenant.tipPresets.length}, 1fr)`, gap: 6 }}>
                  {tenant.tipPresets.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={`mod-option ${tipPercent === pct ? 'selected' : ''}`}
                      style={{ justifyContent: 'center', marginBottom: 0, padding: '8px 6px' }}
                      onClick={() => setTipPercent(pct)}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment method */}
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>{dict.cart.payment}</div>
                {(['stripe', 'vietqr', 'cash'] as const).map((prov) => (
                  <button
                    key={prov}
                    type="button"
                    className={`mod-option ${paymentProvider === prov ? 'selected' : ''}`}
                    onClick={() => setPaymentProvider(prov)}
                  >
                    <span>
                      {prov === 'stripe' ? dict.cart.stripe : prov === 'vietqr' ? dict.cart.vietqr : dict.cart.cash}
                    </span>
                  </button>
                ))}
              </div>

              {errorMsg && (
                <div style={{ padding: 10, borderRadius: 10, background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: '0.84rem', fontWeight: 600 }}>
                  {errorMsg}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>{dict.cart.subtotal}</span>
                  <span className="tabular">{formatMoney(totals.subtotalMinor, currency)}</span>
                </div>
                {totals.discountMinor > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--matcha)' }}>
                    <span>{dict.cart.discount}</span>
                    <span className="tabular">-{formatMoney(totals.discountMinor, currency)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>{dict.cart.tax} ({(tenant.taxRateBps / 100).toFixed(2)}%)</span>
                  <span className="tabular">{formatMoney(totals.taxMinor, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>{dict.cart.tip} ({tipPercent}%)</span>
                  <span className="tabular">{formatMoney(totals.tipMinor, currency)}</span>
                </div>
                {totals.shippingFeeMinor > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                    <span>{dict.cart.deliveryFee}</span>
                    <span className="tabular">{formatMoney(totals.shippingFeeMinor, currency)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.02rem', paddingTop: 6, borderTop: '1px solid var(--line-strong)' }}>
                  <span>{dict.cart.total}</span>
                  <span className="tabular">{formatMoney(totals.totalMinor, currency)}</span>
                </div>
              </div>

              <button
                type="button"
                id="checkout-place-order"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={submitting}
                onClick={() => void handlePlaceOrder()}
              >
                {submitting ? dict.cart.placing : `${dict.cart.placeOrder} · ${formatMoney(totals.totalMinor, currency)}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
