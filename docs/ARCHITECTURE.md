# RoastFlow Technical Architecture

## Design Principles

1. **Zero Client Trust (Server-First Pricing):** Clients send only `productId`, `quantity`, `selectedOptionIds`, `voucherCode`, and `tipPercent`. The Fastify API recomputes all prices in integer minor units (`USD` cents / `VND` dong) using `@roastflow/shared/pricing`.
2. **Multi-Tenant Isolation:** Every database entity carries `tenant_id` (and `branch_id` for operational data). Supabase RLS policies in `0002_rls_and_rpcs.sql` strictly restrict staff access to their own tenant while exposing only public menu catalog rows to anonymous visitors.
3. **Concurrency Safety:** Atomic PostgreSQL RPCs (`reserve_pickup_slot`, `redeem_voucher_atomic`, `record_webhook_event`) eliminate race conditions during morning rush hour.
4. **Idempotent Payment Webhooks:** All payment notifications are verified via `crypto.timingSafeEqual` HMAC-SHA256 signatures and deduplicated by `event_id`.
5. **Single-Origin Realtime Proxy:** Next.js proxies `/api/v1/*` and streams `/api/events` (SSE) to avoid browser CORS friction and guarantee sub-second delivery between customer checkout and Barista KDS.
6. **White-Label Dynamic Tokens:** Brand colors, wordmark, radius, tax rate, and currency live on `tenants.theme_config` and are injected into CSS custom properties (`--brand-primary`, `--brand-accent`, `--brand-surface`, `--brand-radius`) in real time.

## Payment Adapter Pattern

`apps/api/src/adapters/payment.ts` isolates provider-specific logic (`Stripe`, `VietQR`, `Cash`) so new gateways (Square, Adyen, PayOS, MoMo) can be dropped in without touching order orchestration.
