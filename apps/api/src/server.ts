import type { IncomingMessage, ServerResponse } from 'node:http';
import Fastify from 'fastify';
import { configureApp } from './build-app.js';

const app = Fastify({ logger: false });
let readyPromise: Promise<void> | null = null;

function ensureReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      await configureApp(app);
      await app.ready();
    })();
  }
  return readyPromise;
}

if (!process.env.VERCEL) {
  await ensureReady();
  const PORT = Number(process.env.PORT || 4000);
  const HOST = process.env.HOST || '0.0.0.0';

  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`RoastFlow API listening at http://localhost:${PORT}`);
    console.log(`OpenAPI Swagger docs available at http://localhost:${PORT}/docs`);
  } catch (err) {
    console.error('Failed to start RoastFlow API:', err);
    process.exit(1);
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    await ensureReady();
    app.server.emit('request', req, res);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'BOOT_ERROR',
        message: err instanceof Error ? err.message : String(err),
      })
    );
  }
}
