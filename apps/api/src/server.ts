import Fastify from 'fastify';
import { configureApp } from './build-app.js';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

const app = Fastify({ logger: false });
await configureApp(app);

try {
  await app.listen({ port: PORT, host: HOST });
  console.log(`RoastFlow API listening at http://localhost:${PORT}`);
  console.log(`OpenAPI Swagger docs available at http://localhost:${PORT}/docs`);
} catch (err) {
  console.error('Failed to start RoastFlow API:', err);
  process.exit(1);
}

export default app;
