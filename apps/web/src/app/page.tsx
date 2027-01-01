'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Flame,
  Plus,
} from 'lucide-react';
import { convertFromUsdCents, formatMoney } from '@roastflow/shared';
import { useApp } from '@/components/AppProvider';
import { AiBaristaBar } from '@/components/AiBaristaBar';
import { t } from '@/lib/i18n';

export default function StorefrontPage() {
  const {
    loading,
    error,
    tenant,
    activeBranch,
    categories,
    products,
    locale,
    currency,
    lastOrder,
    setBuilderProduct,
    setCartOpen,
    notify,
  } = useApp();
  const dict = t(locale);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [reviewIdx, setReviewIdx] = useState(0);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  if (loading && !tenant) {
    return (
      <div className="container" style={{ padding: '64px 24px', textAlign: 'center', color: 'var(--ink-muted)' }}>
        Loading RoastFlow menu...
      </div>
    );
  }

  if (error || !tenant || !activeBranch) {
    return (
      <div className="container" style={{ padding: '64px 24px', textAlign: 'center' }}>
        <h1 className="font-display">RoastFlow API Offline</h1>
        <p style={{ color: 'var(--ink-muted)' }}>{error || 'Unable to load menu catalog.'}</p>
      </div>
    );
  }

  const visibleProducts = products.filter((p) =>
    selectedCategory === 'all' ? true : p.categoryId === selectedCategory
  );

  const featureIcons = [Coffee, Flame, Award, Clock];
  const activeReview = dict.landing.reviews[reviewIdx] ?? dict.landing.reviews[0];

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes('@')) return;
    setSubscribed(true);
    setEmail('');
    notify(dict.landing.clubDone);
  };

  return (
    <>
      {/* 1. Full-Bleed Moody Hero (Bean Scene rhythm, modernized typography) */}
      <section className="bs-hero">
        <div className="bs-hero-inner">
          <div className="bs-hero-copy">
            <div className="bs-hero-kicker">{dict.hero.eyebrow}</div>
            <h1 className="bs-hero-title">{dict.hero.titleItalic}</h1>
            <p className="bs-hero-desc">
              {locale === 'vi' ? tenant.themeConfig.taglineVi : tenant.themeConfig.taglineEn}
            </p>
            <div className="hero-actions">
              <a href="#menu-catalog" className="btn bs-btn-gold" id="hero-browse-menu">
                {dict.hero.ctaOrder}
              </a>
              <Link href="/demo" className="btn bs-btn-outline-light" id="hero-try-demo">
                {dict.hero.ctaDemo}
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="bs-hero-meta">
              <div>
                <strong>{activeBranch.code}</strong>
                <span>{activeBranch.name}</span>
              </div>
              <div>
                <strong>{activeBranch.hoursLabel}</strong>
                <span>{locale === 'vi' ? 'Mở cửa mỗi ngày' : 'Open daily'}</span>
              </div>
              <div>
                <strong>2.9 min</strong>
                <span>{dict.landing.statPrep}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {lastOrder && lastOrder.status !== 'cancelled' && (
        <div className="container" style={{ marginTop: 24 }}>
          <div className="active-order-bar" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={18} />
              <span>
                <strong>{lastOrder.orderCode}</strong> ({lastOrder.customerName}) ·{' '}
                {dict.paymentModal.statuses[lastOrder.status]}
              </span>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setCartOpen(true)}>
              {dict.paymentModal.viewStatus}
            </button>
          </div>
        </div>
      )}

      {/* 2. Discover Brand Story Split */}
      <section className="bs-section" id="about-story">
        <div className="container bs-story-grid">
          <div>
            <h2 className="bs-section-title" style={{ marginBottom: 18 }}>
              {dict.landing.storyTitle}
            </h2>
            <p style={{ margin: '0 0 28px', fontSize: '1.05rem', lineHeight: 1.72, color: 'var(--ink-muted)', maxWidth: 520 }}>
              {dict.landing.storyBody}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <a href="#menu-catalog" className="btn btn-primary">
                {dict.landing.storyCta}
              </a>
              <Link href="/kds" className="btn btn-outline">
                {dict.nav.kds}
              </Link>
            </div>
          </div>
          <div className="bs-story-media">
            <img
              src="/images/discover-beans-cup.jpg"
              alt="Overhead matte cream ceramic cup surrounded by roasted single-origin coffee beans on travertine stone"
            />
          </div>
        </div>
      </section>

      {/* 3. Live Interactive Menu + AI Barista */}
      <section className="bs-section" id="menu-catalog" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="bs-section-head">
            <h2 className="bs-section-title">{dict.landing.menuTitle}</h2>
            <p className="bs-section-sub">{dict.landing.menuSub}</p>
          </div>

          <AiBaristaBar />

          <div className="tabs-bar">
            <div className="tabs-list" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                className={`tab-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                {dict.menu.all}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  className={`tab-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {locale === 'vi' ? cat.nameVi : cat.nameEn}
                </button>
              ))}
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', whiteSpace: 'nowrap' }}>
              {visibleProducts.length} {dict.menu.items}
            </span>
          </div>

          <div className="product-grid" style={{ marginBottom: 0 }}>
            {visibleProducts.map((product) => {
              const priceMinor = convertFromUsdCents(
                product.basePriceUsdCents,
                currency,
                tenant.vndPerUsd
              );
              return (
                <article
                  key={product.id}
                  id={`product-card-${product.id}`}
                  className={`product-card ${!product.isAvailable ? 'sold-out' : ''}`}
                >
                  <div className="product-img-wrap">
                    <img
                      src={product.imageUrl}
                      alt={locale === 'vi' ? product.nameVi : product.nameEn}
                    />
                    <div className="product-badge-pos">
                      {!product.isAvailable ? (
                        <span className="badge badge-danger">{dict.menu.soldOut}</span>
                      ) : product.isFeatured ? (
                        <span className="badge badge-matcha">{dict.menu.featured}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="product-body">
                    <h3 className="product-title">
                      {locale === 'vi' ? product.nameVi : product.nameEn}
                    </h3>
                    <p className="product-desc">
                      {locale === 'vi' ? product.descriptionVi : product.descriptionEn}
                    </p>
                    <div className="product-meta">
                      <span>
                        {product.calories} {dict.menu.cal}
                      </span>
                      {product.caffeineMg > 0 && (
                        <span>
                          {product.caffeineMg} {dict.menu.caffeine}
                        </span>
                      )}
                      {product.allergens.length === 0 && (
                        <span style={{ color: 'var(--matcha)' }}>{dict.menu.dairyFree}</span>
                      )}
                    </div>
                    <div className="product-footer">
                      <span className="price">{formatMoney(priceMinor, currency)}</span>
                      <button
                        type="button"
                        id={`order-btn-${product.id}`}
                        className={`btn btn-sm ${product.isAvailable ? 'btn-primary' : 'btn-outline'}`}
                        disabled={!product.isAvailable}
                        onClick={() => setBuilderProduct(product)}
                      >
                        <Plus size={14} />
                        {product.isAvailable
                          ? product.modifierGroupIds.length > 0
                            ? dict.menu.customize
                            : dict.menu.quickAdd
                          : dict.menu.soldOut}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Why Are We Different? (4 crisp editorial cards replacing PNG icons) */}
      <section className="bs-section">
        <div className="container">
          <div className="bs-section-head">
            <h2 className="bs-section-title">{dict.landing.diffTitle}</h2>
            <p className="bs-section-sub">{dict.landing.diffSub}</p>
          </div>

          <div className="bs-feature-grid">
            {dict.landing.features.map((feat, i) => {
              const Icon = featureIcons[i] ?? Coffee;
              return (
                <article key={feat.title} className="bs-feature-card">
                  <div className="bs-feature-icon" aria-hidden="true">
                    <Icon size={24} strokeWidth={1.7} />
                  </div>
                  <h3>{feat.title}</h3>
                  <p>{feat.desc}</p>
                </article>
              );
            })}
          </div>

          <div className="bs-feature-cta">
            <p style={{ margin: '0 0 4px', color: 'var(--ink-muted)', fontSize: '0.96rem' }}>
              {dict.landing.diffTagline}
            </p>
            <p className="font-display" style={{ margin: '0 0 18px', fontSize: '1.5rem', fontWeight: 500 }}>
              {dict.landing.diffStrong}
            </p>
            <Link href="/demo" className="btn bs-btn-gold">
              {dict.landing.diffCta}
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Full-Bleed "Amazing Morning" CTA Banner */}
      <section className="bs-morning-banner">
        <div className="container bs-morning-grid">
          <div>
            <h2 className="bs-section-title" style={{ color: '#fffaf3', marginBottom: 16 }}>
              {dict.landing.morningTitle}
            </h2>
            <p style={{ margin: '0 0 28px', color: 'rgba(255, 250, 243, 0.84)', fontSize: '1.02rem', lineHeight: 1.65, maxWidth: 500 }}>
              {dict.landing.morningBody}
            </p>
            <div className="hero-actions">
              <a href="#menu-catalog" className="btn bs-btn-gold">
                {dict.landing.morningCta}
              </a>
              <Link href="/admin" className="btn bs-btn-outline-light">
                {dict.admin.themeStudio}
              </Link>
            </div>
          </div>

          <div className="bs-morning-stats">
            <div>
              <strong>2.9m</strong>
              <span>{dict.landing.statPrep}</span>
            </div>
            <div>
              <strong>&lt;300ms</strong>
              <span>{dict.landing.statSync}</span>
            </div>
            <div>
              <strong>0%</strong>
              <span>{dict.landing.statFee}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Customer Testimonials Carousel (real copy replacing Lorem Ipsum) */}
      <section className="bs-section">
        <div className="container">
          <div className="bs-section-head">
            <h2 className="bs-section-title">{dict.landing.reviewsTitle}</h2>
            <p className="bs-section-sub">{dict.landing.reviewsSub}</p>
          </div>

          <div className="bs-testimonial-wrap">
            <span className="bs-quote-mark" aria-hidden="true">“</span>
            <p className="bs-quote-text">{activeReview.quote}</p>
            <div className="bs-quote-author">
              <strong>{activeReview.author}</strong>
              <span>{activeReview.role}</span>
            </div>

            <div className="bs-arrow-row">
              <button
                type="button"
                aria-label="Previous review"
                className="bs-nav-arrow prev"
                onClick={() =>
                  setReviewIdx((idx) => (idx - 1 + dict.landing.reviews.length) % dict.landing.reviews.length)
                }
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                aria-label="Next review"
                className="bs-nav-arrow next"
                onClick={() => setReviewIdx((idx) => (idx + 1) % dict.landing.reviews.length)}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Morning Club Newsletter Banner */}
      <section className="bs-newsletter" id="morning-club">
        <div className="container" style={{ maxWidth: 720 }}>
          <h2 className="bs-section-title" style={{ color: '#fffaf3' }}>
            {dict.landing.clubTitle}
          </h2>
          <p style={{ margin: '12px auto 0', color: 'rgba(255, 250, 243, 0.78)', fontSize: '1rem', maxWidth: 520 }}>
            {dict.landing.clubSub}
          </p>

          {subscribed ? (
            <div
              style={{
                marginTop: 24,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 22px',
                borderRadius: 999,
                background: 'rgba(223, 176, 108, 0.18)',
                border: '1px solid rgba(223, 176, 108, 0.4)',
                color: '#f3cf95',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={16} />
              {dict.landing.clubDone}
            </div>
          ) : (
            <form className="bs-newsletter-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                required
                aria-label={dict.landing.clubPlaceholder}
                placeholder={dict.landing.clubPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn bs-btn-gold">
                {dict.landing.clubCta}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
