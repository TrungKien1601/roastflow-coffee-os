'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, Clock, Printer, X } from 'lucide-react';
import type { Order, OrderStatus } from '@roastflow/shared';
import { api } from '@/lib/api';
import { useApp } from './AppProvider';
import { t } from '@/lib/i18n';

interface KdsBoardProps {
  compact?: boolean;
}

const QUICK_STOCK_CONTROLS = [
  { kind: 'ingredient' as const, targetId: 'oat_milk', labelEn: 'Oat Milk', labelVi: 'Sữa yến mạch' },
  { kind: 'ingredient' as const, targetId: 'matcha_powder', labelEn: 'Uji Matcha', labelVi: 'Matcha Uji' },
  { kind: 'ingredient' as const, targetId: 'cold_foam', labelEn: 'Cold Foam', labelVi: 'Kem muối' },
  { kind: 'product' as const, targetId: 'prod-butter-croissant', labelEn: 'Croissant', labelVi: 'Croissant' },
];

export function KdsBoard({ compact = false }: KdsBoardProps) {
  const {
    activeBranch,
    orders,
    stockFlags,
    locale,
    soundEnabled,
    setSoundEnabled,
    notify,
  } = useApp();
  const dict = t(locale);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [stickerOrder, setStickerOrder] = useState<Order | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);

  if (!activeBranch) return null;

  const branchOrders = orders.filter(
    (o) =>
      o.branchId === activeBranch.id &&
      o.status !== 'completed' &&
      o.status !== 'cancelled'
  );

  const incoming = branchOrders.filter((o) => o.status === 'pending' || o.status === 'confirmed');
  const brewing = branchOrders.filter((o) => o.status === 'preparing');
  const ready = branchOrders.filter((o) => o.status === 'ready' || o.status === 'delivering');

  const isFlagSoldOut = (kind: 'product' | 'ingredient', targetId: string) => {
    if (!stockFlags) return false;
    return kind === 'product'
      ? stockFlags.soldOutProductIds.includes(targetId)
      : stockFlags.soldOutIngredientKeys.includes(targetId);
  };

  const handleToggleStock = async (kind: 'product' | 'ingredient', targetId: string, label: string) => {
    const nextSoldOut = !isFlagSoldOut(kind, targetId);
    try {
      await api.toggleStock({
        branchId: activeBranch.id,
        kind,
        targetId,
        soldOut: nextSoldOut,
      });
      notify(nextSoldOut ? `86'd: ${label} locked across all menus` : `Restocked: ${label} is back live`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock update failed');
    }
  };

  const handleAdvance = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await api.updateOrderStatus(orderId, nextStatus);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update ticket');
    }
  };

  const renderSla = (order: Order) => {
    const start = new Date(order.prepStartedAtIso ?? order.createdAtIso).getTime();
    const end =
      order.status === 'ready' || order.status === 'completed'
        ? new Date(order.readyAtIso ?? order.completedAtIso ?? order.updatedAtIso).getTime()
        : nowMs;
    const mins = Math.max(0, (end - start) / 60_000);
    const whole = Math.floor(mins);
    const secs = Math.floor((mins - whole) * 60);
    const label = `${whole}:${String(secs).padStart(2, '0')}`;
    const level =
      order.status === 'ready' || order.status === 'completed'
        ? 'ok'
        : mins >= 5
          ? 'urgent'
          : mins >= 3
            ? 'warn'
            : 'ok';
    return { label, level };
  };

  const renderTicket = (order: Order) => {
    const sla = renderSla(order);
    return (
      <article
        key={order.id}
        className={`ticket ${sla.level === 'urgent' ? 'ticket-urgent' : sla.level === 'warn' ? 'ticket-warn' : ''}`}
      >
        <div className="ticket-top">
          <div>
            <span className="ticket-code">{order.orderCode}</span>
            <span style={{ marginLeft: 8, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {order.customerName}
            </span>
          </div>
          <span
            className={`badge tabular ${
              sla.level === 'urgent' ? 'badge-danger' : sla.level === 'warn' ? 'badge-amber' : 'badge-matcha'
            }`}
          >
            <Clock size={11} />
            {sla.label}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
          <span className="badge badge-neutral">
            {order.orderType === 'dine_in'
              ? `Table ${order.tableCode ?? 'QR'}`
              : order.orderType === 'delivery'
                ? 'Delivery'
                : order.pickupSlotLabel || 'Pickup'}
          </span>
          <span className={`badge ${order.payment.status === 'paid' ? 'badge-matcha' : 'badge-amber'}`}>
            {order.payment.provider.toUpperCase()} · {order.payment.status.toUpperCase()}
          </span>
        </div>

        <ul className="ticket-items">
          {order.items.map((item) => (
            <li key={item.id}>
              <strong>
                {item.quantity}× {locale === 'vi' ? item.productNameVi : item.productNameEn}
              </strong>
              {item.modifiers.length > 0 && (
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', paddingLeft: 14 }}>
                  {item.modifiers.map((m) => (locale === 'vi' ? m.optionNameVi : m.optionNameEn)).join(', ')}
                </div>
              )}
              {item.note && (
                <div style={{ fontSize: '0.76rem', color: 'var(--brand-accent)', paddingLeft: 14 }}>
                  Note: {item.note}
                </div>
              )}
            </li>
          ))}
        </ul>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(order.status === 'pending' || order.status === 'confirmed') && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => void handleAdvance(order.id, 'preparing')}
            >
              {order.status === 'pending' && order.payment.provider === 'cash'
                ? dict.kds.confirmCash
                : dict.kds.startBrewing}
            </button>
          )}
          {order.status === 'preparing' && (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              style={{ flex: 1 }}
              onClick={() => void handleAdvance(order.id, 'ready')}
            >
              {dict.kds.markReady}
            </button>
          )}
          {(order.status === 'ready' || order.status === 'delivering') && (
            <button
              type="button"
              className="btn btn-matcha btn-sm"
              style={{ flex: 1 }}
              onClick={() => void handleAdvance(order.id, 'completed')}
            >
              {dict.kds.complete}
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            aria-label={dict.kds.printSticker}
            onClick={() => setStickerOrder(order)}
          >
            <Printer size={13} />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="kds-wrap">
      <div className="kds-toolbar">
        <div>
          <strong style={{ fontSize: '0.9rem' }}>{dict.kds.quick86}</strong>
          <div className="chip-row" style={{ marginTop: 6 }}>
            {QUICK_STOCK_CONTROLS.map((ctrl) => {
              const soldOut = isFlagSoldOut(ctrl.kind, ctrl.targetId);
              const label = locale === 'vi' ? ctrl.labelVi : ctrl.labelEn;
              return (
                <button
                  key={ctrl.targetId}
                  type="button"
                  id={`kds-86-${ctrl.targetId}`}
                  className={`btn btn-sm ${soldOut ? 'btn-danger' : 'btn-outline'}`}
                  onClick={() => void handleToggleStock(ctrl.kind, ctrl.targetId, label)}
                >
                  {soldOut ? `86'd: ${label}` : `In Stock: ${label}`}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setSoundEnabled(!soundEnabled)}
        >
          {soundEnabled ? <Bell size={14} /> : <BellOff size={14} />}
          {soundEnabled ? dict.kds.soundOn : dict.kds.soundOff}
        </button>
      </div>

      <div className={`kds-columns ${compact ? 'kds-columns-compact' : ''}`}>
        <div className="kds-col">
          <div className="kds-col-head">
            <span>{dict.kds.colNew}</span>
            <span className="badge badge-accent tabular">{incoming.length}</span>
          </div>
          {incoming.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)' }}>{dict.kds.emptyCol}</div>
          ) : (
            incoming.map(renderTicket)
          )}
        </div>

        <div className="kds-col">
          <div className="kds-col-head">
            <span>{dict.kds.colBrewing}</span>
            <span className="badge badge-amber tabular">{brewing.length}</span>
          </div>
          {brewing.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)' }}>{dict.kds.emptyCol}</div>
          ) : (
            brewing.map(renderTicket)
          )}
        </div>

        {!compact && (
          <div className="kds-col">
            <div className="kds-col-head">
              <span>{dict.kds.colReady}</span>
              <span className="badge badge-matcha tabular">{ready.length}</span>
            </div>
            {ready.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)' }}>{dict.kds.emptyCol}</div>
            ) : (
              ready.map(renderTicket)
            )}
          </div>
        )}
      </div>

      {compact && ready.length > 0 && (
        <div className="kds-col" style={{ minHeight: 'auto' }}>
          <div className="kds-col-head">
            <span>{dict.kds.colReady}</span>
            <span className="badge badge-matcha tabular">{ready.length}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {ready.map(renderTicket)}
          </div>
        </div>
      )}

      {stickerOrder && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStickerOrder(null);
          }}
        >
          <div className="modal-card" style={{ maxWidth: 360 }}>
            <div className="modal-header">
              <strong>{dict.kds.printSticker} (58mm Thermal)</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStickerOrder(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="sticker-preview printable-sticker">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderBottom: '1px solid #111', paddingBottom: 6, marginBottom: 8 }}>
                  <span>{stickerOrder.orderCode}</span>
                  <span>{stickerOrder.orderType.toUpperCase()}</span>
                </div>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{stickerOrder.customerName}</div>
                <div style={{ fontSize: '0.7rem', marginBottom: 8 }}>{stickerOrder.branchName}</div>
                {stickerOrder.items.map((item) => (
                  <div key={item.id} style={{ borderTop: '1px dashed #666', paddingTop: 6, marginTop: 6 }}>
                    <div style={{ fontWeight: 700 }}>
                      {item.quantity}x {item.productNameEn}
                    </div>
                    {item.modifiers.map((m) => (
                      <div key={m.optionId}>- {m.optionNameEn}</div>
                    ))}
                    {item.note && <div>* {item.note}</div>}
                  </div>
                ))}
                <div style={{ borderTop: '1px solid #111', marginTop: 10, paddingTop: 6, textAlign: 'center', fontSize: '0.68rem' }}>
                  RoastFlow Live Kitchen OS
                </div>
              </div>
            </div>
            <div className="modal-footer" style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => window.print()}>
                <Printer size={14} /> Print 58mm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
