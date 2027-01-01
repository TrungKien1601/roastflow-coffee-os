'use client';

import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { convertFromUsdCents, formatMoney, validateModifierSelections } from '@roastflow/shared';
import { useApp } from './AppProvider';
import { t } from '@/lib/i18n';

export function DrinkBuilderModal() {
  const {
    tenant,
    builderProduct,
    setBuilderProduct,
    modifierGroups,
    products,
    locale,
    currency,
    addToCart,
    setCartOpen,
    notify,
  } = useApp();
  const dict = t(locale);

  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  const productGroups = useMemo(() => {
    if (!builderProduct) return [];
    return modifierGroups.filter((g) => builderProduct.modifierGroupIds.includes(g.id));
  }, [builderProduct, modifierGroups]);

  // Seed default selections whenever a product is opened
  useEffect(() => {
    if (!builderProduct) return;
    const defaults: string[] = [];
    for (const group of productGroups) {
      if (group.minSelect > 0) {
        const preferred =
          group.options.find((o) => o.isDefault && o.isAvailable) ??
          group.options.find((o) => o.isAvailable);
        if (preferred) defaults.push(preferred.id);
      }
    }
    setSelectedOptionIds(defaults);
    setQty(1);
    setNote('');
  }, [builderProduct, productGroups]);

  if (!builderProduct || !tenant) return null;

  const baseMinor = convertFromUsdCents(builderProduct.basePriceUsdCents, currency, tenant.vndPerUsd);
  const optionDeltaMinor = selectedOptionIds.reduce((sum, optId) => {
    const opt = productGroups.flatMap((g) => g.options).find((o) => o.id === optId);
    if (!opt) return sum;
    return sum + convertFromUsdCents(opt.priceDeltaUsdCents, currency, tenant.vndPerUsd);
  }, 0);

  const lineTotalMinor = (baseMinor + optionDeltaMinor) * qty;
  const validation = validateModifierSelections(productGroups, selectedOptionIds);
  const hasSoldOutSelection = selectedOptionIds.some((id) => {
    const opt = productGroups.flatMap((g) => g.options).find((o) => o.id === id);
    return !opt || !opt.isAvailable;
  });

  const pairs = products.filter(
    (p) => builderProduct.pairedProductIds.includes(p.id) && p.isAvailable
  );

  const handleToggleOption = (groupId: string, optionId: string, maxSelect: number) => {
    const group = productGroups.find((g) => g.id === groupId);
    if (!group) return;
    setSelectedOptionIds((prev) => {
      if (maxSelect === 1) {
        const withoutGroup = prev.filter((id) => !group.options.some((o) => o.id === id));
        return [...withoutGroup, optionId];
      }
      if (prev.includes(optionId)) {
        return prev.filter((id) => id !== optionId);
      }
      const inGroup = prev.filter((id) => group.options.some((o) => o.id === id));
      if (inGroup.length >= maxSelect) return prev;
      return [...prev, optionId];
    });
  };

  const handleAdd = () => {
    if (!validation.valid || hasSoldOutSelection) return;
    addToCart(builderProduct.id, selectedOptionIds, qty, note);
    notify(`${qty}× ${locale === 'vi' ? builderProduct.nameVi : builderProduct.nameEn} added`);
    setBuilderProduct(null);
    setCartOpen(true);
  };

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? builderProduct.nameVi : builderProduct.nameEn}
      onClick={(e) => {
        if (e.target === e.currentTarget) setBuilderProduct(null);
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 500 }}>
              {locale === 'vi' ? builderProduct.nameVi : builderProduct.nameEn}
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-subtle)', marginTop: 2 }}>
              {builderProduct.calories} {dict.menu.cal}
              {builderProduct.caffeineMg > 0 ? ` · ${builderProduct.caffeineMg} ${dict.menu.caffeine}` : ''}
              {builderProduct.allergens.length > 0
                ? ` · ${dict.menu.allergens}: ${builderProduct.allergens.join(', ')}`
                : ` · ${dict.menu.dairyFree}`}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Close"
            onClick={() => setBuilderProduct(null)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '120px 1fr',
              gap: 16,
              alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <img
              src={builderProduct.imageUrl}
              alt={builderProduct.nameEn}
              style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 12 }}
            />
            <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5, color: 'var(--ink-muted)' }}>
              {locale === 'vi' ? builderProduct.descriptionVi : builderProduct.descriptionEn}
            </p>
          </div>

          {productGroups.map((group) => (
            <div key={group.id} className="mod-group">
              <div className="mod-group-head">
                <strong style={{ fontSize: '0.92rem' }}>
                  {locale === 'vi' ? group.nameVi : group.nameEn}
                </strong>
                <span className={`badge ${group.minSelect > 0 ? 'badge-accent' : 'badge-neutral'}`}>
                  {group.minSelect > 0
                    ? dict.menu.required
                    : `${dict.menu.optional} · ${dict.menu.maxSelect} ${group.maxSelect}`}
                </span>
              </div>
              {group.options.map((opt) => {
                const selected = selectedOptionIds.includes(opt.id);
                const delta = convertFromUsdCents(opt.priceDeltaUsdCents, currency, tenant.vndPerUsd);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!opt.isAvailable}
                    className={`mod-option ${selected ? 'selected' : ''}`}
                    onClick={() => handleToggleOption(group.id, opt.id, group.maxSelect)}
                  >
                    <span>
                      {locale === 'vi' ? opt.nameVi : opt.nameEn}
                      {!opt.isAvailable && (
                        <span style={{ marginLeft: 8, color: 'var(--danger)', fontSize: '0.75rem' }}>
                          ({dict.menu.temporarilyOut})
                        </span>
                      )}
                    </span>
                    <span className="tabular" style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                      {delta > 0 ? `+${formatMoney(delta, currency)}` : 'Included'}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}

          <div style={{ marginBottom: pairs.length ? 18 : 0 }}>
            <label htmlFor="builder-note" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, marginBottom: 6 }}>
              {dict.menu.addNote}
            </label>
            <textarea
              id="builder-note"
              rows={2}
              className="textarea"
              placeholder={dict.menu.notePlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {pairs.length > 0 && (
            <div style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-subtle)', marginBottom: 8 }}>
                {dict.menu.pairsWith}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {pairs.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="chip"
                    onClick={() => {
                      addToCart(p.id, [], 1, '');
                      notify(`+1 ${locale === 'vi' ? p.nameVi : p.nameEn}`);
                    }}
                  >
                    + {locale === 'vi' ? p.nameVi : p.nameEn} (
                    {formatMoney(convertFromUsdCents(p.basePriceUsdCents, currency, tenant.vndPerUsd), currency)})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'var(--brand-surface-alt)', border: '1px solid var(--line-strong)', borderRadius: 999, padding: '4px 8px' }}>
            <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus size={15} />
            </button>
            <span className="tabular" style={{ minWidth: 18, textAlign: 'center', fontWeight: 700 }}>{qty}</span>
            <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => setQty((q) => Math.min(20, q + 1))}>
              <Plus size={15} />
            </button>
          </div>

          <button
            type="button"
            id="builder-add-to-bag"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={!validation.valid || hasSoldOutSelection}
            onClick={handleAdd}
          >
            {dict.menu.addToBag} · {formatMoney(lineTotalMinor, currency)}
          </button>
        </div>
      </div>
    </div>
  );
}
