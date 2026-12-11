import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import type { Mailer } from './mailer.js';

const NOW = 1_000_000;
const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  message: 'Hello, I have a job for you!',
  lang: 'en',
  ts: NOW - 10_000,
};

function setup() {
  const send = vi.fn<Mailer['send']>().mockResolvedValue();
  const app = createApp({ mailer: { send }, now: () => NOW });
  const post = (body: unknown, ip = '1.2.3.4') =>
    app.request('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    });
  return { app, send, post };
}

describe('api', () => {
  it('reports health', async () => {
    const res = await setup().app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('sends a valid message', async () => {
    const { post, send } = setup();
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ada@example.com', lang: 'en' }),
    );
  });

  it('rejects invalid input with field errors', async () => {
    const { post, send } = setup();
    const res = await post({ ...valid, email: 'nope', message: 'hi' });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { issues: Record<string, string[]> };
    expect(Object.keys(body.issues)).toEqual(expect.arrayContaining(['email', 'message']));
    expect(send).not.toHaveBeenCalled();
  });

  it('silently drops honeypot and too-fast submissions', async () => {
    const { post, send } = setup();
    expect((await post({ ...valid, website: 'spam.example' })).status).toBe(200);
    expect((await post({ ...valid, ts: NOW - 500 })).status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it('rate-limits per IP', async () => {
    const { post } = setup();
    for (let i = 0; i < 5; i++) expect((await post(valid)).status).toBe(200);
    expect((await post(valid)).status).toBe(429);
    expect((await post(valid, '5.6.7.8')).status).toBe(200);
  });

  it('rejects oversized bodies without sending', async () => {
    const { post, send } = setup();
    const res = await post({ ...valid, message: 'x'.repeat(40_000) });
    expect(res.status).toBe(413);
    expect(send).not.toHaveBeenCalled();
  });

  it('returns 502 when delivery fails', async () => {
    const app = createApp({
      mailer: { send: () => Promise.reject(new Error('smtp down')) },
      now: () => NOW,
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await app.request('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(valid),
    });
    expect(res.status).toBe(502);
  });
});
