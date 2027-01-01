import type { Metadata } from 'next';
import Link from 'next/link';
import { AppProvider } from '@/components/AppProvider';
import { TopNav } from '@/components/TopNav';
import { DrinkBuilderModal } from '@/components/DrinkBuilderModal';
import { CartDrawer } from '@/components/CartDrawer';
import './globals.css';

export const metadata: Metadata = {
  title: 'RoastFlow — Specialty Coffee Ordering & Live Kitchen OS',
  description:
    'Multi-tenant white-label coffee ordering storefront, real-time Barista KDS, HMAC-verified Stripe & VietQR webhooks, and owner analytics built with Next.js, Node.js, and Supabase.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400&family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400&family=JetBrains+Mono:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AppProvider>
          <TopNav />
          <main>{children}</main>
          <footer
            style={{
              background: '#170f0a',
              color: 'rgba(249, 245, 239, 0.78)',
              padding: '56px 0 36px',
              fontSize: '0.88rem',
            }}
          >
            <div
              className="container"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 36,
                marginBottom: 40,
              }}
            >
              <div>
                <div
                  className="font-display"
                  style={{ fontSize: '1.6rem', fontStyle: 'italic', color: '#fffaf3', marginBottom: 12 }}
                >
                  RoastFlow
                </div>
                <p style={{ margin: 0, lineHeight: 1.65, color: 'rgba(249, 245, 239, 0.68)' }}>
                  White-label specialty coffee ordering &amp; live Barista Kitchen OS powered by Next.js 15, Node.js Fastify, and Supabase Realtime.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 12px', color: '#fffaf3', fontSize: '0.92rem' }}>Explore</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <a href="/#about-story">Our Story</a>
                  <a href="/#menu-catalog">Interactive Menu</a>
                  <a href="/#morning-club">Morning Club (20% off)</a>
                  <Link href="/demo">Split-Screen Live Demo</Link>
                </div>
              </div>
              <div>
                <h4 style={{ margin: '0 0 12px', color: '#fffaf3', fontSize: '0.92rem' }}>Operations</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <Link href="/kds">Barista KDS</Link>
                  <Link href="/admin">White-Label Studio</Link>
                  <a href="/api-docs" target="_blank" rel="noreferrer">OpenAPI / Swagger</a>
                </div>
              </div>
              <div>
                <h4 style={{ margin: '0 0 12px', color: '#fffaf3', fontSize: '0.92rem' }}>Roasteries</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'rgba(249, 245, 239, 0.68)' }}>
                  <span>418 S Spring St, Downtown LA</span>
                  <span>24 Nguyen Sieu, District 1, HCMC</span>
                  <span>hello@roastflow.demo</span>
                </div>
              </div>
            </div>
            <div
              className="container"
              style={{
                paddingTop: 22,
                borderTop: '1px solid rgba(249, 245, 239, 0.12)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 12,
                fontSize: '0.78rem',
                color: 'rgba(249, 245, 239, 0.5)',
              }}
            >
              <span>© 2026 RoastFlow Atelier · Concept adapted from Bean Scene Coffee Community layout.</span>
              <span>Next.js 15 · Fastify · Supabase</span>
            </div>
          </footer>
          <DrinkBuilderModal />
          <CartDrawer />
        </AppProvider>
      </body>
    </html>
  );
}
