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
import {
  AnimatedStat,
  BackToTopButton,
  ParallaxHeroBg,
  Reveal,
  ScrollProgressBar,
} from '@/components/MotionPrimitives';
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

  const handleOpenProductById = (id: string) => {
    const found = products.find((p) => p.id === id);
    if (found) setBuilderProduct(found);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes('@')) return;
    setSubscribed(true);
    setEmail('');
    notify(dict.landing.clubDone);
  };

  return (
    <>
      <ScrollProgressBar />

      {/* 1. Full-Bleed Parallax Hero + Staggered Entrance Choreography */}
      <section className="bs-hero">
        <ParallaxHeroBg imageUrl="/images/morning-banner-espresso.jpg" />
        <div className="bs-hero-scrim" aria-hidden="true" />
        <div className="bs-hero-inner">
          <div className="bs-hero-copy">
            <div className="bs-hero-kicker hero-stagger-1">{dict.hero.eyebrow}</div>
            <h1 className="bs-hero-title hero-stagger-2">{dict.hero.titleItalic}</h1>
            <p className="bs-hero-desc hero-stagger-3">
              {locale === 'vi' ? tenant.themeConfig.taglineVi : tenant.themeConfig.taglineEn}
            </p>
            <div className="hero-actions hero-stagger-4">
              <a href="#menu-catalog" className="btn bs-btn-gold" id="hero-browse-menu">
                {dict.hero.ctaOrder}
              </a>
              <Link href="/demo" className="btn bs-btn-outline-light" id="hero-try-demo">
                {dict.hero.ctaDemo}
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="bs-hero-meta hero-stagger-4">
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

        {/* Floating live steep highlight */}
        <div className="bs-hero-float-card" aria-hidden="true">
          <span className="bs-float-pulse" />
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(255,250,243,0.72)' }}>
              {dict.landing.heroFloatLabel}
            </div>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', fontWeight: 500 }}>
              {dict.landing.heroFloatVal}
            </strong>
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

      {/* 2. Kraft Paper Band — Story Split 1 (Copy left · Visual right) */}
      <section className="bs-section surface-paper-kraft" id="about-story">
        <div className="container bs-story-grid">
          <Reveal variant="left">
            <h2 className="bs-section-title" style={{ marginBottom: 18 }}>
              {dict.landing.storyTitle}
            </h2>
            <p style={{ margin: '0 0 28px', fontSize: '1.05rem', lineHeight: 1.72, color: '#4d3e34', maxWidth: 520 }}>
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
          </Reveal>
          <Reveal variant="right" delayMs={140}>
            <div className="bs-story-media">
              <img
                src="/images/discover-beans-cup.jpg"
                alt="Overhead matte cream ceramic cup surrounded by roasted single-origin coffee beans on travertine stone"
              />
              <div className="story-spec-pill">
                Roast Lot
                <strong>100% Single-Origin</strong>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Crisp White Band — Alternating Cold Brew Story Split 2 (Visual left · Copy right) */}
      <section className="bs-section surface-paper-white">
        <div className="container">
          <Reveal variant="up">
            <div className="craft-divider">{dict.landing.craftDivider}</div>
          </Reveal>
          <div className="bs-story-grid">
            <Reveal variant="left">
              <div className="bs-story-media">
                <img
                  src="/images/cold-brew-orange.jpg"
                  alt="Slow-steeped Blood Orange Cold Brew Tonic with amber espresso gradient"
                />
                <div className="story-spec-pill">
                  {dict.landing.coldBrewBadgeLabel}
                  <strong>{dict.landing.coldBrewBadgeVal}</strong>
                </div>
              </div>
            </Reveal>
            <Reveal variant="right" delayMs={140}>
              <h2 className="bs-section-title" style={{ marginBottom: 16 }}>
                {dict.landing.coldBrewTitle}
              </h2>
              <p style={{ margin: '0 0 22px', fontSize: '1.02rem', lineHeight: 1.72, color: 'var(--ink-muted)', maxWidth: 520 }}>
                {dict.landing.coldBrewBody}
              </p>
              <div className="brew-spec-row">
                {dict.landing.coldBrewSpecs.map((spec) => (
                  <div key={spec.label} className="brew-spec-chip">
                    <strong>{spec.val}</strong>
                    <span>{spec.label}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn bs-btn-gold"
                onClick={() => handleOpenProductById('prod-cold-brew-orange')}
              >
                {dict.landing.coldBrewCta}
                <ArrowRight size={15} />
              </button>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Elevated 3-Card Brew Method Carousel (Nescafé equipment deck style) */}
      <section className="bs-section surface-paper-kraft">
        <div className="container">
          <Reveal variant="up">
            <div className="bs-section-head">
              <h2 className="bs-section-title">{dict.landing.brewDeckTitle}</h2>
              <p className="bs-section-sub" style={{ color: '#54453a' }}>{dict.landing.brewDeckSub}</p>
            </div>
          </Reveal>

          <div className="brew-carousel-track">
            {dict.landing.brewMethods.map((method, idx) => (
              <Reveal key={method.id} variant="up" delayMs={idx * 120}>
                <article className="brew-card" style={{ height: '100%' }}>
                  <div className="brew-card-media">
                    <img src={method.image} alt={method.title} />
                    <div className="product-badge-pos">
                      <span className="badge badge-matcha">{method.tag}</span>
                    </div>
                  </div>
                  <div className="brew-card-body">
                    <div style={{ fontSize: '0.76rem', color: 'var(--brand-accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {method.meta}
                    </div>
                    <h3 className="font-display" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 500 }}>
                      {method.title}
                    </h3>
                    <p style={{ margin: '0 0 12px', fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--ink-muted)', flex: 1 }}>
                      {method.desc}
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleOpenProductById(method.id)}
                    >
                      {dict.landing.brewTryCta}
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Live Interactive Menu + AI Barista */}
      <section className="bs-section" id="menu-catalog">
        <div className="container">
          <Reveal variant="up">
            <div className="bs-section-head">
              <h2 className="bs-section-title">{dict.landing.menuTitle}</h2>
              <p className="bs-section-sub">{dict.landing.menuSub}</p>
            </div>
          </Reveal>

          <Reveal variant="scale" delayMs={80}>
            <AiBaristaBar />
          </Reveal>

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
            {visibleProducts.map((product, idx) => {
              const priceMinor = convertFromUsdCents(
                product.basePriceUsdCents,
                currency,
                tenant.vndPerUsd
              );
              return (
                <Reveal key={product.id} variant="up" delayMs={(idx % 4) * 70}>
                  <article
                    id={`product-card-${product.id}`}
                    className={`product-card ${!product.isAvailable ? 'sold-out' : ''}`}
                    style={{ height: '100%' }}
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
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Why Are We Different? (White surface band + staggered reveal cards) */}
      <section className="bs-section surface-paper-white">
        <div className="container">
          <Reveal variant="up">
            <div className="bs-section-head">
              <h2 className="bs-section-title">{dict.landing.diffTitle}</h2>
              <p className="bs-section-sub">{dict.landing.diffSub}</p>
            </div>
          </Reveal>

          <div className="bs-feature-grid">
            {dict.landing.features.map((feat, i) => {
              const Icon = featureIcons[i] ?? Coffee;
              return (
                <Reveal key={feat.title} variant="up" delayMs={i * 90}>
                  <article className="bs-feature-card" style={{ height: '100%' }}>
                    <div className="bs-feature-icon" aria-hidden="true">
                      <Icon size={24} strokeWidth={1.7} />
                    </div>
                    <h3>{feat.title}</h3>
                    <p>{feat.desc}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>

          <Reveal variant="up" delayMs={200}>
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
          </Reveal>
        </div>
      </section>

      {/* 7. Full-Bleed "Amazing Morning" Banner with Animated Counters */}
      <section className="bs-morning-banner">
        <div className="container bs-morning-grid">
          <Reveal variant="left">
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
          </Reveal>

          <Reveal variant="right" delayMs={150}>
            <div className="bs-morning-stats">
              <div>
                <strong>
                  <AnimatedStat target={2.9} decimals={1} suffix="m" />
                </strong>
                <span>{dict.landing.statPrep}</span>
              </div>
              <div>
                <strong>
                  <AnimatedStat target={300} prefix="<" suffix="ms" />
                </strong>
                <span>{dict.landing.statSync}</span>
              </div>
              <div>
                <strong>
                  <AnimatedStat target={0} suffix="%" />
                </strong>
                <span>{dict.landing.statFee}</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. Testimonials Carousel with smooth crossfade + dot indicators */}
      <section className="bs-section">
        <div className="container">
          <Reveal variant="up">
            <div className="bs-section-head">
              <h2 className="bs-section-title">{dict.landing.reviewsTitle}</h2>
              <p className="bs-section-sub">{dict.landing.reviewsSub}</p>
            </div>
          </Reveal>

          <Reveal variant="scale" delayMs={100}>
            <div className="bs-testimonial-wrap">
              <span className="bs-quote-mark" aria-hidden="true">“</span>
              <div key={reviewIdx} className="quote-animate">
                <p className="bs-quote-text">{activeReview.quote}</p>
                <div className="bs-quote-author">
                  <strong>{activeReview.author}</strong>
                  <span>{activeReview.role}</span>
                </div>
              </div>

              <div className="quote-dots" role="tablist" aria-label="Select testimonial">
                {dict.landing.reviews.map((rev, i) => (
                  <button
                    key={rev.author}
                    type="button"
                    role="tab"
                    aria-selected={reviewIdx === i}
                    aria-label={rev.author}
                    className={`quote-dot ${reviewIdx === i ? 'active' : ''}`}
                    onClick={() => setReviewIdx(i)}
                  />
                ))}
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
          </Reveal>
        </div>
      </section>

      {/* 9. Morning Club Newsletter Banner */}
      <section className="bs-newsletter" id="morning-club">
        <div className="container" style={{ maxWidth: 720 }}>
          <Reveal variant="up">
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
          </Reveal>
        </div>
      </section>

      <BackToTopButton label={dict.landing.backToTop} />
    </>
  );
}
