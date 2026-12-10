import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createMailer, mailerConfigFromEnv } from './mailer.js';

const port = Number(process.env.PORT ?? 8787);
const app = createApp({ mailer: createMailer(mailerConfigFromEnv()) });

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.info(`[api] listening on :${info.port}`);
});

// Graceful shutdown so `docker compose up` swaps containers cleanly.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  });
}
