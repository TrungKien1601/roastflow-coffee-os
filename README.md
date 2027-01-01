# RoastFlow — Specialty Coffee Ordering & Live Kitchen OS

A production-structured, **multi-tenant white-label coffee ordering platform** built with **Next.js 15 (App Router) · Node.js (Fastify + OpenAPI) · Supabase (PostgreSQL, RLS, Realtime)**.

Runs **zero-config out of the box** in sandbox mode with live SSE synchronization, HMAC-SHA256 webhook verification, and persistent Supabase SQL migrations ready for production deployment.

## Standout Features

- **Split-Screen Live Demo (`/demo`)**: Interactive Customer Mobile View side-by-side with a live Barista KDS Tablet View. Place an order on the left, trigger an HMAC-verified payment webhook, and watch the ticket chime into the KDS on the right instantly.
- **White-Label Theme Studio (`/admin`)**: Swap brand name, header wordmark, colors, border radius, and tax rate — updates repaint every open storefront and KDS window live via SSE.
- **Real-Time 86'd Stock Lock**: Baristas can 1-tap `86` *Oat Milk*, *Uji Matcha*, *Cold Foam*, or *Croissant* from the KDS; affected items & modifiers lock immediately across menus and return HTTP `409 Conflict` on checkout.
- **Server-First Minor-Units Pricing**: Client-sent prices are ignored; `@roastflow/shared` computes integer USD cents / VND dong totals, tax bps, tips, vouchers, and loyalty discounts deterministically.
- **Idempotent HMAC Payment Webhooks**: Pluggable `Stripe` and `VietQR` payment adapters with `timingSafeEqual` HMAC signature checks and duplicate event deduplication.
- **Throttled Pickup Time Slots & QR Dine-In**: Limits orders per 10-minute pickup window to prevent morning rush overload; supports `?table=04` QR dine-in links.
- **AI Barista Assistant**: Natural-language drink recommender (EN/VI) with allergen filtering, stock awareness, and rule-based fallback when `OPENAI_API_KEY` is unset.
- **Live KDS with SLA Timers & 58mm Thermal Sticker Print**: Color-coded wait timers (`<3m`, `3–5m`, `>5m`), synthesized Web Audio bell chime, and printable cup stickers (`@media print`).
- **Multi-Branch Analytics & CSV Export**: Gross revenue, AOV, prep time, repeat rate, 7×12 peak-hour demand heatmap, top modifiers, and one-click CSV accounting export.
- **Bilingual i18n & Dual Currency**: Instant `EN / VI` and `USD / VND` switcher.

## Monorepo Structure

```text
roastflow/
├── apps/
│   ├── web/                  # Next.js 15 App Router + Vanilla CSS white-label design system
│   └── api/                  # Node.js Fastify API + OpenAPI/Swagger (/docs) + SSE hub
├── packages/
│   └── shared/               # Domain types, Zod schemas, deterministic pricing engine
├── supabase/
│   ├── migrations/           # 0001_initial_schema.sql + 0002_rls_and_rpcs.sql
│   └── seed/                 # seed.sql
├── docs/
│   ├── ARCHITECTURE.md       # System & security blueprint for CTOs/clients
│   └── UPWORK_SALES_KIT.md   # 90-second Loom script + Upwork 3-tier pricing kit
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Quick Start

```bash
pnpm install
pnpm build
pnpm test
pnpm dev
```

- **Storefront:** `http://localhost:3000`
- **Split-Screen Live Demo:** `http://localhost:3000/demo`
- **Barista KDS:** `http://localhost:3000/kds`
- **Admin & White-Label Studio:** `http://localhost:3000/admin`
- **OpenAPI Swagger Docs:** `http://localhost:3000/api-docs` (or `http://localhost:4000/docs`)

## Free Live Deploy (Render + Vercel — No Credit Card)

This monorepo ships with [`render.yaml`](render.yaml) (Fastify API on Render Free Tier) and [`apps/web/vercel.json`](apps/web/vercel.json) (Next.js 15 frontend on Vercel Hobby):

1. Deploy API via Blueprint: https://render.com/deploy?repo=https://github.com/TrungKien1601/roastflow-coffee-os
2. Import repo on Vercel with **Root Directory = `apps/web`** and set `API_INTERNAL_URL` to your Render API URL.

See full step-by-step instructions in [`docs/DEPLOY_VERCEL_RENDER.md`](docs/DEPLOY_VERCEL_RENDER.md).

## Connecting Supabase Production

1. Create a Supabase project and run `supabase/migrations/0001_initial_schema.sql`, `0002_rls_and_rpcs.sql`, and `supabase/seed/seed.sql`.
2. Copy `.env.example` to `.env` and set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `PAYMENT_WEBHOOK_SECRET`.
3. Never expose `SUPABASE_SERVICE_ROLE_KEY` to `apps/web`.
