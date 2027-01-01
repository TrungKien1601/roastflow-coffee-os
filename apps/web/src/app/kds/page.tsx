'use client';

import { useApp } from '@/components/AppProvider';
import { KdsBoard } from '@/components/KdsBoard';
import { t } from '@/lib/i18n';

export default function KdsPage() {
  const { activeBranch, locale } = useApp();
  const dict = t(locale);

  return (
    <div className="container-wide" style={{ paddingTop: 28, paddingBottom: 48 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h1 className="font-display" style={{ margin: 0, fontSize: '2rem', fontWeight: 500 }}>
            {dict.kds.title}
          </h1>
          {activeBranch && (
            <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
              {activeBranch.name} · {activeBranch.address}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="badge badge-matcha">&lt;3m {dict.kds.slaOk}</span>
          <span className="badge badge-amber">3–5m {dict.kds.slaWarn}</span>
          <span className="badge badge-danger">&gt;5m {dict.kds.slaUrgent}</span>
        </div>
      </div>

      <KdsBoard />
    </div>
  );
}
