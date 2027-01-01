'use client';

import { useState } from 'react';
import { ExternalLink, RotateCcw, Smartphone, Tablet, Zap } from 'lucide-react';
import { convertFromUsdCents, formatMoney } from '@roastflow/shared';
import { api } from '@/lib/api';
import { useApp } from '@/components/AppProvider';
import { KdsBoard } from '@/components/KdsBoard';
import { t } from '@/lib/i18n';

export default function SplitDemoPage() {
  const {
    tenant,
    activeBranch,
    products,
    locale,
    currency,
    setBuilderProduct,
    setLastOrder,
    refreshAll,
    notify,
  } = useApp();
  const dict = t(locale);
  const [quickSending, setQuickSending] = useState(false);

  const handleOneClickTestOrder = async () => {
    if (!activeBranch) return;
    setQuickSending(true);
    try {
      const created = await api.createOrder({
        branchId: activeBranch.id,
        orderType: 'pickup',
        customerName: 'Alex (Demo)',
        customerPhone: '+15550199',
        currency,
        tipPercent: 15,
        paymentProvider: 'stripe',
        redeemLoyaltyReward: false,
        items: [
          {
            productId: 'prod-iced-oat-latte',
            quantity: 1,
            selectedOptionIds: ['opt-size-16', 'opt-milk-oat', 'opt-sweet-50'],
            note: 'Split-screen live demo order',
          },
        ],
      });
      await api.simulateWebhook(created.order.id, `evt_split_${created.order.id}`, 'paid');
      setLastOrder(created.order);
      notify(`${created.order.orderCode} paid via HMAC webhook & synced to KDS!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Quick order blocked');
    } finally {
      setQuickSending(false);
    }
  };

  const handleReset = async () => {
    await api.resetDemo();
    await refreshAll();
    notify(dict.demo.resetSuccess);
  };

  if (!tenant || !activeBranch) {
    return (
      <div className="container-wide" style={{ padding: '48px 24px', color: 'var(--ink-muted)' }}>
        Loading live demo...
      </div>
    );
  }

  return (
    <div className="container-wide" style={{ paddingTop: 28 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 22,
        }}
      >
        <div>
          <h1 className="font-display" style={{ margin: 0, fontSize: '2rem', fontWeight: 500 }}>
            {dict.demo.title}
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--ink-muted)', maxWidth: 680, fontSize: '0.95rem' }}>
            {dict.demo.subtitle}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            id="demo-quick-order"
            className="btn btn-accent btn-sm"
            disabled={quickSending}
            onClick={() => void handleOneClickTestOrder()}
          >
            <Zap size={14} />
            {dict.demo.oneClickOrder}
          </button>
          <a href="/api-docs" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
            <ExternalLink size={14} />
            {dict.nav.openApi}
          </a>
          <button
            type="button"
            id="demo-reset-sandbox"
            className="btn btn-outline btn-sm"
            onClick={() => void handleReset()}
          >
            <RotateCcw size={14} />
            {dict.nav.resetDemo}
          </button>
        </div>
      </div>

      <div className="split-demo-grid">
        {/* Left: Interactive Customer Phone View */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            <Smartphone size={15} />
            {dict.demo.leftLabel}
          </div>
          <div className="phone-frame">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 4px 12px', borderBottom: '1px solid var(--line)', marginBottom: 12 }}>
              <strong className="font-display" style={{ fontSize: '1.15rem' }}>
                {tenant.themeConfig.logoText}
              </strong>
              <span className="badge badge-neutral">{activeBranch.code}</span>
            </div>

            <div className="product-grid product-grid-compact">
              {products.map((product) => {
                const priceMinor = convertFromUsdCents(
                  product.basePriceUsdCents,
                  currency,
                  tenant.vndPerUsd
                );
                return (
                  <article
                    key={product.id}
                    className={`product-card ${!product.isAvailable ? 'sold-out' : ''}`}
                  >
                    <div className="product-img-wrap">
                      <img src={product.imageUrl} alt={product.nameEn} />
                      {!product.isAvailable && (
                        <div className="product-badge-pos">
                          <span className="badge badge-danger">{dict.menu.soldOut}</span>
                        </div>
                      )}
                    </div>
                    <div className="product-body" style={{ padding: 10 }}>
                      <h3 className="product-title" style={{ fontSize: '0.88rem' }}>
                        {locale === 'vi' ? product.nameVi : product.nameEn}
                      </h3>
                      <div className="product-footer" style={{ paddingTop: 6 }}>
                        <span className="price" style={{ fontSize: '0.84rem' }}>
                          {formatMoney(priceMinor, currency)}
                        </span>
                        <button
                          type="button"
                          className={`btn btn-sm ${product.isAvailable ? 'btn-primary' : 'btn-outline'}`}
                          style={{ padding: '4px 9px', fontSize: '0.72rem' }}
                          disabled={!product.isAvailable}
                          onClick={() => setBuilderProduct(product)}
                        >
                          {product.isAvailable ? '+' : '86'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Live Barista KDS Tablet View */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            <Tablet size={15} />
            {dict.demo.rightLabel}
          </div>
          <div className="tablet-frame">
            <KdsBoard compact />
          </div>
        </section>
      </div>
    </div>
  );
}
