import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import type { Mailer } from './mailer.js';
import { createRateLimiter, type RateLimiter } from './rate-limit.js';
import type { StatusService } from './status.js';

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  message: z.string().trim().min(10).max(5000),
  lang: z.enum(['fr', 'en']).default('fr'),
  /** Honeypot: must stay empty. */
  website: z.string().optional(),
  /** Timestamp (ms) set when the form was rendered: time-trap against bots. */
  ts: z.coerce.number().optional(),
});

export type ContactMessage = z.infer<typeof contactSchema>;

export interface AppDeps {
  mailer: Mailer;
  limiter?: RateLimiter;
  now?: () => number;
  /** Submissions faster than this after page load are treated as bots. */
  minFillMs?: number;
  /** Uptime Kuma reader for /api/status (absent: endpoint answers 503). */
  status?: StatusService;
}

/** Client IP as seen by Caddy (first hop of X-Forwarded-For). */
const clientIp = (h: (name: string) => string | undefined) =>
  h('x-forwarded-for')?.split(',')[0]?.trim() || h('x-real-ip') || 'unknown';

export function createApp({
  mailer,
  limiter = createRateLimiter({ limit: 5, windowMs: 15 * 60_000 }),
  now = Date.now,
  minFillMs = 3000,
  status,
}: AppDeps) {
  const app = new Hono().basePath('/api');

  app.get('/health', (c) => c.json({ status: 'ok' }));

  // Server HP: public, cacheable, never exposes Kuma itself.
  app.get('/status', async (c) => {
    c.header('Cache-Control', 'public, max-age=60');
    if (!status) return c.json({ ok: false, error: 'not_configured' }, 503);
    try {
      return c.json(await status.get());
    } catch (err) {
      console.error('[status] Kuma unreachable', err);
      return c.json({ ok: false, error: 'unavailable' }, 503);
    }
  });

  // A 5,000-character message fits easily; anything far larger is abuse.
  const limitBody = bodyLimit({
    maxSize: 32 * 1024,
    onError: (c) => c.json({ ok: false, error: 'too_large' }, 413),
  });

  app.post('/contact', limitBody, async (c) => {
    const isJson = c.req.header('content-type')?.includes('application/json') ?? false;
    let raw: unknown;
    try {
      raw = isJson ? await c.req.json() : await c.req.parseBody();
    } catch {
      return c.json({ ok: false, error: 'invalid_body' }, 400);
    }

    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        { ok: false, error: 'validation', issues: z.flattenError(parsed.error).fieldErrors },
        400,
      );
    }
    const msg = parsed.data;

    // Bots: answer "ok" so they don't retry, but send nothing.
    const tooFast = msg.ts !== undefined && msg.ts > 0 && now() - msg.ts < minFillMs;
    if (msg.website || tooFast) {
      return c.json({ ok: true });
    }

    if (
      !limiter.hit(
        clientIp((n) => c.req.header(n)),
        now(),
      )
    ) {
      return c.json({ ok: false, error: 'rate_limited' }, 429);
    }

    try {
      await mailer.send(msg);
    } catch (err) {
      console.error('[contact] mail delivery failed', err);
      return c.json({ ok: false, error: 'delivery_failed' }, 502);
    }

    // No-JS fallback: a classic form post goes back to the page with a flag.
    if (!isJson) {
      const back = msg.lang === 'en' ? '/en/contact/?sent=1' : '/contact/?sent=1';
      return c.redirect(back, 303);
    }
    return c.json({ ok: true });
  });

  app.notFound((c) => c.json({ ok: false, error: 'not_found' }, 404));

  return app;
}
