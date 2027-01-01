'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { useApp } from './AppProvider';
import { t } from '@/lib/i18n';

export function TopNav() {
  const pathname = usePathname();
  const {
    tenant,
    branches,
    activeBranch,
    locale,
    currency,
    cartCount,
    setLocale,
    setCurrency,
    setBranchId,
    setCartOpen,
  } = useApp();
  const dict = t(locale);

  const navItems = [
    { href: '/', label: dict.nav.menu },
    { href: '/demo', label: dict.nav.demo },
    { href: '/kds', label: dict.nav.kds },
    { href: '/admin', label: dict.nav.admin },
  ];

  return (
    <header className="topnav">
      <div className="container-wide topnav-inner">
        <Link href="/" className="brand-mark" id="nav-brand-logo">
          <span className="brand-dot" aria-hidden="true" />
          <span>{tenant?.themeConfig.logoText ?? 'RoastFlow'}</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              id={`nav-link-${item.href === '/' ? 'menu' : item.href.slice(1)}`}
              className={`nav-link ${pathname === item.href ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="nav-controls">
          {branches.length > 0 && activeBranch && (
            <select
              aria-label="Select branch"
              id="nav-branch-select"
              className="select-pill"
              value={activeBranch.id}
              onChange={(e) => void setBranchId(e.target.value)}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          )}

          <div className="seg-toggle" role="group" aria-label="Language">
            <button
              type="button"
              id="toggle-lang-en"
              className={locale === 'en' ? 'active' : ''}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
            <button
              type="button"
              id="toggle-lang-vi"
              className={locale === 'vi' ? 'active' : ''}
              onClick={() => setLocale('vi')}
            >
              VI
            </button>
          </div>

          <div className="seg-toggle" role="group" aria-label="Currency">
            <button
              type="button"
              id="toggle-cur-usd"
              className={currency === 'USD' ? 'active' : ''}
              onClick={() => setCurrency('USD')}
            >
              USD
            </button>
            <button
              type="button"
              id="toggle-cur-vnd"
              className={currency === 'VND' ? 'active' : ''}
              onClick={() => setCurrency('VND')}
            >
              VND
            </button>
          </div>

          <button
            type="button"
            id="nav-open-cart"
            className="btn btn-primary btn-sm"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={15} />
            <span>{dict.nav.cart}</span>
            <span className="tabular">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
