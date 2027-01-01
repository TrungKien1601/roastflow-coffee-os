'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { convertFromUsdCents, formatMoney, type AiBaristaResponse } from '@roastflow/shared';
import { api } from '@/lib/api';
import { useApp } from './AppProvider';
import { t } from '@/lib/i18n';

export function AiBaristaBar() {
  const { activeBranch, products, tenant, locale, currency, setBuilderProduct } = useApp();
  const dict = t(locale);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiBaristaResponse | null>(null);

  const runPrompt = async (text: string) => {
    if (!activeBranch || !text.trim()) return;
    setLoading(true);
    try {
      const res = await api.askAiBarista(text.trim(), activeBranch.id, locale);
      setResult(res);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ai-bar" aria-label={dict.aiBarista.title}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="var(--brand-accent)" />
          <strong style={{ fontSize: '0.94rem' }}>{dict.aiBarista.title}</strong>
          <span className="badge badge-neutral">
            {result?.mode === 'llm' ? 'LLM Live' : 'Stock-Aware Smart Match'}
          </span>
        </div>
      </div>

      <form
        className="ai-bar-form"
        onSubmit={(e) => {
          e.preventDefault();
          void runPrompt(prompt);
        }}
      >
        <input
          id="ai-barista-input"
          className="input"
          placeholder={dict.aiBarista.placeholder}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button id="ai-barista-submit" type="submit" className="btn btn-accent" disabled={loading || prompt.trim().length < 2}>
          {loading ? dict.aiBarista.loading : dict.aiBarista.button}
        </button>
      </form>

      <div className="chip-row">
        {dict.aiBarista.quickPrompts.map((qp) => (
          <button
            key={qp}
            type="button"
            className="chip"
            onClick={() => {
              setPrompt(qp);
              void runPrompt(qp);
            }}
          >
            {qp}
          </button>
        ))}
      </div>

      {result && tenant && (
        <div style={{ marginTop: 14 }}>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            {locale === 'vi' ? result.summaryVi : result.summaryEn}
          </p>
          <div className="ai-results">
            {result.recommendations.map((rec) => {
              const p = products.find((item) => item.id === rec.productId);
              if (!p) return null;
              const price = convertFromUsdCents(p.basePriceUsdCents, currency, tenant.vndPerUsd);
              return (
                <button
                  key={rec.productId}
                  type="button"
                  className="ai-pick"
                  onClick={() => setBuilderProduct(p)}
                >
                  <img src={p.imageUrl} alt={p.nameEn} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: '0.86rem' }}>{locale === 'vi' ? p.nameVi : p.nameEn}</strong>
                      <span className="badge badge-matcha">{rec.matchScore}%</span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                      {locale === 'vi' ? rec.reasonVi : rec.reasonEn}
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginTop: 4 }} className="tabular">
                      {formatMoney(price, currency)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
