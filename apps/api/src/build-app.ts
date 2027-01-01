import crypto from 'node:crypto';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  aiBaristaSchema,
  createOrderSchema,
  paymentWebhookSchema,
  toggleStockSchema,
  updateOrderStatusSchema,
  updateThemeSchema,
  type OrderStatus,
} from '@roastflow/shared';
import { signWebhookPayload, verifyWebhookSignature } from './adapters/payment.js';
import { RealtimeHub } from './realtime/hub.js';
import { recommendWithAiBarista } from './services/ai-barista.js';
import { ApiError, DemoStore } from './store/demo-store.js';
import { isSupabaseConfigured } from './store/supabase.js';

export interface AppContext {
  app: FastifyInstance;
  store: DemoStore;
  hub: RealtimeHub;
}

export async function configureApp(app: FastifyInstance): Promise<{ app: FastifyInstance; store: DemoStore; hub: RealtimeHub }> {
  const hub = new RealtimeHub();
  const store = new DemoStore(hub);

  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'RoastFlow Coffee Ordering & Live Kitchen OS API',
        description:
          'Production-structured Node.js/Fastify API featuring multi-tenant white-label theming, deterministic minor-units server-side pricing, atomic pickup slots & vouchers, HMAC-signed idempotent payment webhooks, live 86\'d stock sync, AI Barista assistant, and SSE realtime streaming.',
        version: '1.0.0',
      },
      tags: [
        { name: 'Storefront', description: 'Menu bootstrap, pickup slots, AI Barista' },
        { name: 'Orders', description: 'Authoritative order creation & KDS lifecycle' },
        { name: 'Payments', description: 'HMAC-verified idempotent webhooks' },
        { name: 'Operations', description: 'Live 86\'d stock toggle, White-label Studio, Analytics' },
      ],
    },
  });

  try {
    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: false,
      },
    });
  } catch (err) {
    console.warn('Swagger UI static assets unavailable in serverless bundle:', err);
  }

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ApiError) {
      return reply.status(err.statusCode).send({
        error: err.code,
        message: err.message,
      });
    }
    const fastifyErr = err as { statusCode?: number; message?: string };
    const status = fastifyErr.statusCode && fastifyErr.statusCode >= 400 ? fastifyErr.statusCode : 500;
    return reply.status(status).send({
      error: status === 429 ? 'RATE_LIMITED' : 'INTERNAL_ERROR',
      message: fastifyErr.message ?? 'Unexpected server error',
    });
  });

  app.get('/', async () => ({
    service: 'RoastFlow Coffee Ordering & Live Kitchen OS API',
    status: 'ok',
    docs: '/docs',
    health: '/health',
    bootstrap: '/api/v1/bootstrap',
  }));

  app.get('/health', async () => ({
    status: 'ok',
    mode: isSupabaseConfigured() ? 'supabase' : 'sandbox_memory',
    sseClients: hub.clientCount,
    timestampIso: new Date().toISOString(),
  }));

  app.get(
    '/api/v1/bootstrap',
    { schema: { tags: ['Storefront'], summary: 'Fetch tenant, branches, menu, stock flags & slots' } },
    async (req) => {
      const q = req.query as { branchId?: string };
      return store.getBootstrap(q.branchId);
    }
  );

  app.get(
    '/api/v1/orders',
    { schema: { tags: ['Orders'], summary: 'List orders by branch and optional status' } },
    async (req) => {
      const q = req.query as { branchId?: string; status?: OrderStatus };
      return { orders: store.listOrders(q.branchId, q.status) };
    }
  );

  app.get(
    '/api/v1/orders/:id',
    { schema: { tags: ['Orders'], summary: 'Fetch single order by ID or orderCode' } },
    async (req, reply) => {
      const params = req.params as { id: string };
      const order = store.getOrderByIdOrCode(params.id);
      if (!order) {
        return reply.status(404).send({ error: 'ORDER_NOT_FOUND', message: 'Order not found' });
      }
      return { order };
    }
  );

  app.post(
    '/api/v1/orders',
    { schema: { tags: ['Orders'], summary: 'Create order with server-side pricing & atomic checks' } },
    async (req, reply) => {
      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? 'Invalid order payload',
          issues: parsed.error.issues,
        });
      }
      const order = store.createOrder(parsed.data);
      return reply.status(201).send({ order });
    }
  );

  app.patch(
    '/api/v1/orders/:id/status',
    { schema: { tags: ['Orders'], summary: 'Advance or cancel order status (KDS / Admin)' } },
    async (req, reply) => {
      const params = req.params as { id: string };
      const parsed = updateOrderStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? 'Invalid status payload',
        });
      }
      const order = store.updateOrderStatus(
        params.id,
        parsed.data.status,
        parsed.data.cancelReason
      );
      return { order };
    }
  );

  app.post(
    '/api/v1/webhooks/payment',
    { schema: { tags: ['Payments'], summary: 'HMAC-verified idempotent payment webhook receiver' } },
    async (req, reply) => {
      const rawBody = JSON.stringify(req.body ?? {});
      const signature = req.headers['x-roastflow-signature'] as string | undefined;
      if (!verifyWebhookSignature(rawBody, signature)) {
        return reply.status(401).send({
          error: 'INVALID_SIGNATURE',
          message: 'Webhook HMAC signature verification failed.',
        });
      }
      const parsed = paymentWebhookSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: 'VALIDATION_ERROR',
          message: 'Invalid webhook payload',
        });
      }
      const hash = crypto.createHash('sha256').update(rawBody).digest('hex');
      const result = store.processPaymentWebhook(parsed.data, hash);
      return { ok: true, duplicate: result.duplicate, order: result.order };
    }
  );

  app.post(
    '/api/v1/payments/:orderId/simulate-webhook',
    { schema: { tags: ['Payments'], summary: 'Sign & dispatch sandbox payment webhook for demo' } },
    async (req, reply) => {
      const params = req.params as { orderId: string };
      const body = (req.body ?? {}) as { eventId?: string; status?: 'paid' | 'failed' };
      const order = store.getOrderByIdOrCode(params.orderId);
      if (!order) {
        return reply.status(404).send({ error: 'ORDER_NOT_FOUND', message: 'Order not found' });
      }
      const payload = {
        eventId: body.eventId ?? `evt_sim_${order.id}_paid`,
        provider: order.payment.provider === 'vietqr' ? ('vietqr' as const) : ('stripe' as const),
        orderId: order.id,
        status: body.status ?? ('paid' as const),
        amountMinor: order.totalMinor,
        providerRef: order.payment.providerRef,
      };
      const raw = JSON.stringify(payload);
      const signature = signWebhookPayload(raw);

      const injected = await app.inject({
        method: 'POST',
        url: '/api/v1/webhooks/payment',
        headers: {
          'content-type': 'application/json',
          'x-roastflow-signature': signature,
        },
        payload: raw,
      });

      return reply.status(injected.statusCode).send(injected.json());
    }
  );

  app.post(
    '/api/v1/stock/toggle',
    { schema: { tags: ['Operations'], summary: 'Toggle live 86\'d sold-out flag for a branch' } },
    async (req, reply) => {
      const parsed = toggleStockSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Invalid stock payload' });
      }
      const flags = store.toggleStock(parsed.data);
      return { stockFlags: flags };
    }
  );

  app.patch(
    '/api/v1/tenant/theme',
    { schema: { tags: ['Operations'], summary: 'Update white-label branding, tax, tip & currency' } },
    async (req, reply) => {
      const parsed = updateThemeSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? 'Invalid theme payload',
        });
      }
      const tenant = store.updateTenantTheme(parsed.data);
      return { tenant };
    }
  );

  app.get(
    '/api/v1/loyalty/:phone',
    { schema: { tags: ['Storefront'], summary: 'Lookup digital loyalty punch card by phone' } },
    async (req) => {
      const params = req.params as { phone: string };
      return { loyalty: store.getLoyalty(decodeURIComponent(params.phone)) };
    }
  );

  app.get(
    '/api/v1/analytics',
    { schema: { tags: ['Operations'], summary: 'Revenue, AOV, peak-hour heatmap & top modifiers' } },
    async (req) => {
      const q = req.query as { branchId?: string };
      return store.getAnalytics(q.branchId || 'all');
    }
  );

  app.get(
    '/api/v1/analytics/export.csv',
    { schema: { tags: ['Operations'], summary: 'Download orders CSV export for accounting' } },
    async (req, reply) => {
      const q = req.query as { branchId?: string };
      const csv = store.exportOrdersCsv(q.branchId || 'all');
      reply.header('Content-Type', 'text/csv; charset=utf-8');
      reply.header('Content-Disposition', 'attachment; filename="roastflow-orders.csv"');
      return csv;
    }
  );

  app.post(
    '/api/v1/ai-barista',
    { schema: { tags: ['Storefront'], summary: 'AI Barista personalized drink recommender' } },
    async (req, reply) => {
      const parsed = aiBaristaSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Invalid prompt' });
      }
      const result = await recommendWithAiBarista(
        store,
        parsed.data.prompt,
        parsed.data.branchId,
        parsed.data.locale
      );
      return result;
    }
  );

  app.get('/api/v1/events', async (req, reply) => {
    const clientId = crypto.randomUUID();
    hub.addClient(clientId, reply.raw);
    req.raw.on('close', () => {
      hub.removeClient(clientId);
    });
    return reply;
  });

  app.post(
    '/api/v1/demo/reset',
    { schema: { tags: ['Operations'], summary: 'Reset demo sandbox to clean seeded dataset' } },
    async () => {
      store.reset(true);
      return { ok: true, resetAtIso: new Date().toISOString() };
    }
  );

  if (!process.env.VERCEL) {
    const heartbeatTimer = setInterval(() => hub.heartbeat(), 15_000);
    heartbeatTimer.unref?.();
    app.addHook('onClose', async () => {
      clearInterval(heartbeatTimer);
    });
  }

  return { app, store, hub };
}

export async function buildApp(): Promise<AppContext> {
  const app = Fastify({ logger: false });
  return configureApp(app);
}
