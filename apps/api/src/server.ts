import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createMailer, mailerConfigFromEnv, missingMailerSettings } from './mailer.js';
import { createStatusService } from './status.js';

const port = Number(process.env.PORT ?? 8787);
const mailerConfig = mailerConfigFromEnv();

// In production, stop here instead of accepting messages that would only reach the logs.
const missing = missingMailerSettings(mailerConfig);
if (process.env.NODE_ENV === 'production' && missing.length > 0) {
  console.error(`[api] missing SMTP settings: ${missing.join(', ')}. Refusing to start.`);
  process.exit(1);
}

const kumaUrl = process.env.KUMA_URL;
const app = createApp({
  mailer: createMailer(mailerConfig),
  status: kumaUrl
    ? createStatusService({ kumaUrl, slug: process.env.KUMA_STATUS_SLUG || 'portfolio' })
    : undefined,
});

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
