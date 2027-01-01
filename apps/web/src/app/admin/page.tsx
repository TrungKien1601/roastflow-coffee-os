'use client';

import { useEffect, useState } from 'react';
import { Download, Palette, Search } from 'lucide-react';
import {
  convertFromUsdCents,
  formatMoney,
  type AnalyticsSummary,
  type LoyaltyAccount,
} from '@roastflow/shared';
import { api } from '@/lib/api';
import { useApp } from '@/components/AppProvider';
import { t } from '@/lib/i18n';

const BRAND_PRESETS = [
  {
    name: 'RoastFlow Atelier',
    logoText: 'RoastFlow',
    primaryHex: '#1F140E',
    primaryHoverHex: '#3A261B',
    accentHex: '#B46B3A',
    surfaceHex: '#F7F3EE',
    borderRadiusPx: 14,
  },
  {
    name: 'Kyoto Matcha House',
    logoText: 'Uji & Leaf',
    primaryHex: '#1B3A2D',
    primaryHoverHex: '#285240',
    accentHex: '#6F8F45',
    surfaceHex: '#F3F5F0',
    borderRadiusPx: 18,
  },
  {
    name: 'Bắc Espresso Bar',
    logoText: 'Bắc Roast',
    primaryHex: '#2B211B',
    primaryHoverHex: '#46362C',
    accentHex: '#9E3A26',
    surfaceHex: '#F5EFE8',
    borderRadiusPx: 8,
  },
  {
    name: 'Coastal Oat Studio',
    logoText: 'Oat & Salt',
    primaryHex: '#1E2D3B',
    primaryHoverHex: '#2D4357',
    accentHex: '#C2824A',
    surfaceHex: '#F4F6F8',
    borderRadiusPx: 20,
  },
];

export default function AdminPage() {
  const { tenant, branches, products, orders, locale, currency, notify } = useApp();
  const dict = t(locale);

  const [analyticsBranch, setAnalyticsBranch] = useState<string>('all');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loyaltyPhone, setLoyaltyPhone] = useState('+15550199');
  const [loyaltyResult, setLoyaltyResult] = useState<LoyaltyAccount | null>(null);

  // White-label form state
  const [brandName, setBrandName] = useState('RoastFlow Atelier');
  const [logoText, setLogoText] = useState('RoastFlow');
  const [primaryHex, setPrimaryHex] = useState('#1F140E');
  const [accentHex, setAccentHex] = useState('#B46B3A');
  const [surfaceHex, setSurfaceHex] = useState('#F7F3EE');
  const [taxRatePct, setTaxRatePct] = useState('8.25');
  const [radiusPx, setRadiusPx] = useState(14);
  const [savingTheme, setSavingTheme] = useState(false);

  useEffect(() => {
    api.getAnalytics(analyticsBranch).then(setAnalytics).catch(() => setAnalytics(null));
  }, [analyticsBranch, orders.length]);

  useEffect(() => {
    if (!tenant) return;
    setBrandName(tenant.name);
    setLogoText(tenant.themeConfig.logoText);
    setPrimaryHex(tenant.themeConfig.primaryHex);
    setAccentHex(tenant.themeConfig.accentHex);
    setSurfaceHex(tenant.themeConfig.surfaceHex);
    setTaxRatePct((tenant.taxRateBps / 100).toFixed(2));
    setRadiusPx(tenant.themeConfig.borderRadiusPx);
  }, [tenant]);

  const handleSaveTheme = async (override?: (typeof BRAND_PRESETS)[number]) => {
    setSavingTheme(true);
    try {
      const target = override ?? {
        name: brandName,
        logoText,
        primaryHex,
        primaryHoverHex: primaryHex,
        accentHex,
        surfaceHex,
        borderRadiusPx: radiusPx,
      };
      await api.updateTheme({
        name: target.name,
        taxRateBps: Math.round(Number(taxRatePct || 0) * 100),
        themeConfig: {
          logoText: target.logoText,
          primaryHex: target.primaryHex,
          primaryHoverHex: target.primaryHoverHex,
          accentHex: target.accentHex,
          surfaceHex: target.surfaceHex,
          inkHex: target.primaryHex,
          borderRadiusPx: target.borderRadiusPx,
        },
      });
      notify(dict.admin.themeSaved);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Theme update failed');
    } finally {
      setSavingTheme(false);
    }
  };

  const handleLookupLoyalty = async () => {
    try {
      const res = await api.getLoyalty(loyaltyPhone);
      setLoyaltyResult(res.loyalty);
    } catch {
      setLoyaltyResult(null);
    }
  };

  useEffect(() => {
    void handleLookupLoyalty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!tenant) return null;

  const maxHeat = analytics
    ? Math.max(1, ...analytics.peakHourHeatmap.matrix.flat())
    : 1;

  return (
    <div className="container-wide" style={{ paddingTop: 28, paddingBottom: 56 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 22 }}>
        <div>
          <h1 className="font-display" style={{ margin: 0, fontSize: '2rem', fontWeight: 500 }}>
            {dict.admin.title}
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--ink-muted)', fontSize: '0.94rem' }}>
            {dict.admin.subtitle}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="select-pill"
            aria-label="Filter analytics branch"
            value={analyticsBranch}
            onChange={(e) => setAnalyticsBranch(e.target.value)}
          >
            <option value="all">{dict.admin.allBranches}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <a
            href={`/api/v1/analytics/export.csv?branchId=${encodeURIComponent(analyticsBranch)}`}
            className="btn btn-primary btn-sm"
            id="admin-export-csv"
          >
            <Download size={14} />
            {dict.admin.exportCsv}
          </a>
        </div>
      </div>

      {/* KPIs */}
      {analytics && (
        <div className="kpi-grid">
          <div className="panel">
            <div className="kpi-label">{dict.admin.kpiRevenue}</div>
            <div className="kpi-value">
              {formatMoney(convertFromUsdCents(analytics.grossRevenueUsdCents, currency, tenant.vndPerUsd), currency)}
            </div>
          </div>
          <div className="panel">
            <div className="kpi-label">{dict.admin.kpiOrders}</div>
            <div className="kpi-value">{analytics.totalOrders}</div>
          </div>
          <div className="panel">
            <div className="kpi-label">{dict.admin.kpiAov}</div>
            <div className="kpi-value">
              {formatMoney(convertFromUsdCents(analytics.averageOrderValueUsdCents, currency, tenant.vndPerUsd), currency)}
            </div>
          </div>
          <div className="panel">
            <div className="kpi-label">{dict.admin.kpiPrep}</div>
            <div className="kpi-value">{analytics.avgPrepMinutes}m</div>
          </div>
          <div className="panel">
            <div className="kpi-label">{dict.admin.kpiRepeat}</div>
            <div className="kpi-value">{analytics.repeatCustomerRatePct}%</div>
          </div>
        </div>
      )}

      {/* Peak-Hour Heatmap + Top Products */}
      {analytics && (
        <div className="admin-two-col">
          <section className="panel">
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>
              {dict.admin.heatmapTitle}
            </h2>
            <div className="heatmap-grid" aria-label="Peak hour order heatmap">
              <div />
              {analytics.peakHourHeatmap.hours.map((h) => (
                <div key={h} style={{ fontSize: '0.68rem', textAlign: 'center', color: 'var(--ink-subtle)' }}>
                  {h}
                </div>
              ))}
              {analytics.peakHourHeatmap.days.map((day, dIdx) => (
                <div key={day} style={{ display: 'contents' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--ink-muted)' }}>{day}</div>
                  {analytics.peakHourHeatmap.matrix[dIdx].map((val, hIdx) => {
                    const ratio = val / maxHeat;
                    const bg = `color-mix(in srgb, var(--brand-accent) ${Math.round(10 + ratio * 88)}%, var(--brand-surface))`;
                    return (
                      <div
                        key={`${day}-${hIdx}`}
                        className="heatmap-cell"
                        title={`${day} ${analytics.peakHourHeatmap.hours[hIdx]}: ${val} orders`}
                        style={{
                          background: bg,
                          color: ratio > 0.58 ? '#fff' : 'var(--brand-ink)',
                        }}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h2 className="font-display" style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 500 }}>
                {dict.admin.topProducts}
              </h2>
              {analytics.topProducts.map((item) => (
                <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                  <span>{locale === 'vi' ? item.nameVi : item.nameEn}</span>
                  <strong className="tabular">{item.count} sold</strong>
                </div>
              ))}
            </div>
            <div>
              <h3 style={{ margin: '0 0 8px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                {dict.admin.topModifiers}
              </h3>
              <div className="chip-row" style={{ marginTop: 0 }}>
                {analytics.topModifiers.map((m) => (
                  <span key={m.nameEn} className="badge badge-neutral">
                    {m.nameEn} ({m.count})
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* White-Label Studio + Loyalty CRM */}
      <div className="admin-two-col">
        <section className="panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Palette size={18} color="var(--brand-accent)" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem', fontWeight: 500 }}>
              {dict.admin.themeStudio}
            </h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            {dict.admin.themeSub}
          </p>

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-subtle)', marginBottom: 6 }}>
              {dict.admin.presets}
            </div>
            <div className="chip-row" style={{ marginTop: 0 }}>
              {BRAND_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => void handleSaveTheme(preset)}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: preset.accentHex,
                      display: 'inline-block',
                    }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            <div>
              <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.brandName}</label>
              <input className="input" value={brandName} onChange={(e) => setBrandName(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.logoText}</label>
              <input className="input" value={logoText} onChange={(e) => setLogoText(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.primaryColor}</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input type="color" value={primaryHex} onChange={(e) => setPrimaryHex(e.target.value)} style={{ height: 42, width: 46, border: 'none', background: 'none' }} />
                <input className="input font-mono" value={primaryHex} onChange={(e) => setPrimaryHex(e.target.value)} />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.accentColor}</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} style={{ height: 42, width: 46, border: 'none', background: 'none' }} />
                <input className="input font-mono" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.surfaceColor}</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input type="color" value={surfaceHex} onChange={(e) => setSurfaceHex(e.target.value)} style={{ height: 42, width: 46, border: 'none', background: 'none' }} />
                <input className="input font-mono" value={surfaceHex} onChange={(e) => setSurfaceHex(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.taxRate}</label>
                <input className="input tabular" value={taxRatePct} onChange={(e) => setTaxRatePct(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{dict.admin.radius}</label>
                <input className="input tabular" type="number" min={0} max={28} value={radiusPx} onChange={(e) => setRadiusPx(Number(e.target.value))} />
              </div>
            </div>
          </div>

          <button
            type="button"
            id="admin-save-theme"
            className="btn btn-primary"
            style={{ marginTop: 14 }}
            disabled={savingTheme}
            onClick={() => void handleSaveTheme()}
          >
            {dict.admin.saveTheme}
          </button>
        </section>

        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem', fontWeight: 500 }}>
            {dict.admin.loyaltyTitle}
          </h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" value={loyaltyPhone} onChange={(e) => setLoyaltyPhone(e.target.value)} />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleLookupLoyalty()}>
              <Search size={14} /> {dict.admin.lookup}
            </button>
          </div>
          {loyaltyResult && (
            <div style={{ background: 'var(--brand-surface)', padding: 14, borderRadius: 12, border: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{loyaltyResult.customerName}</strong>
                <span className="badge badge-accent">{loyaltyResult.rewardsAvailable} Reward(s)</span>
              </div>
              <div className="stamp-grid">
                {Array.from({ length: loyaltyResult.targetStamps }).map((_, idx) => (
                  <div key={idx} className={`stamp-dot ${idx < loyaltyResult.stamps ? 'filled' : ''}`}>
                    {idx < loyaltyResult.stamps ? '✓' : idx + 1}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                {loyaltyResult.lifetimeOrders} lifetime orders ·{' '}
                {formatMoney(convertFromUsdCents(loyaltyResult.lifetimeSpendUsdCents, currency, tenant.vndPerUsd), currency)} spent
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
            <strong style={{ fontSize: '0.86rem' }}>{dict.admin.stockTitle}</strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
              {products.filter((p) => p.isAvailable).length} / {products.length} catalog items currently active.
              Use the Barista KDS to 86 ingredients live.
            </div>
          </div>
        </section>
      </div>

      {/* Orders & Webhook Ledger */}
      <section className="panel" style={{ overflowX: 'auto' }}>
        <h2 className="font-display" style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 500 }}>
          {dict.admin.recentOrders}
        </h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Branch</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Status</th>
              <th>Payment</th>
              <th style={{ textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.slice(0, 12).map((o) => (
              <tr key={o.id}>
                <td className="font-mono" style={{ fontWeight: 700 }}>{o.orderCode}</td>
                <td>{o.branchName}</td>
                <td>{o.customerName}</td>
                <td><span className="badge badge-neutral">{o.orderType}</span></td>
                <td>
                  <span className={`badge ${o.status === 'completed' || o.status === 'ready' ? 'badge-matcha' : o.status === 'cancelled' ? 'badge-danger' : 'badge-amber'}`}>
                    {o.status}
                  </span>
                </td>
                <td>
                  <span className="font-mono" style={{ fontSize: '0.76rem' }}>
                    {o.payment.provider} · {o.payment.status}
                  </span>
                </td>
                <td className="tabular" style={{ textAlign: 'right', fontWeight: 600 }}>
                  {formatMoney(o.totalMinor, o.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
