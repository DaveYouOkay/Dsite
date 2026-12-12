import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import { createStatusService, parseUptimeBadge } from './status.js';

const page = {
  publicGroupList: [
    {
      monitorList: [
        { id: 1, name: 'Site' },
        { id: 2, name: 'API' },
      ],
    },
  ],
};
const heartbeats = {
  heartbeatList: {
    1: [
      { status: 1, time: '2026-12-12 10:00:00', ping: 40 },
      { status: 1, time: '2026-12-12 10:01:00', ping: 42 },
    ],
    2: [
      { status: 1, time: '2026-12-12 10:00:00', ping: 12 },
      { status: 0, time: '2026-12-12 10:01:00', ping: null },
    ],
  },
  uptimeList: { '1_24': 1, '2_24': 0.5 },
};
const badge = (value: string) =>
  `<svg><g><text x="1">Uptime (30d)</text><text x="2">${value}%</text></g></svg>`;

function kuma() {
  return vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    if (u.endsWith('/api/status-page/portfolio')) return Response.json(page);
    if (u.endsWith('/api/status-page/heartbeat/portfolio')) return Response.json(heartbeats);
    if (u.includes('/api/badge/1/uptime/30d')) return new Response(badge('99.98'));
    if (u.includes('/api/badge/2/uptime/30d')) return new Response(badge('98.5'));
    return new Response('nope', { status: 404 });
  });
}

describe('status', () => {
  it('parses the uptime badge', () => {
    expect(parseUptimeBadge(badge('99.97'))).toBeCloseTo(0.9997);
    expect(parseUptimeBadge(badge('100.0'))).toBe(1);
    expect(parseUptimeBadge('<svg><text>N/A</text></svg>')).toBeNull();
  });

  it('builds a report from Kuma and caches it', async () => {
    const fetch = kuma();
    let t = 0;
    const svc = createStatusService({
      kumaUrl: 'http://kuma:3001/',
      slug: 'portfolio',
      fetch,
      now: () => t,
    });
    const r = await svc.get();
    expect(r.state).toBe('down'); // worst service wins
    expect(r.uptime30).toBeCloseTo((0.9998 + 0.985) / 2);
    expect(r.services[0]).toMatchObject({ name: 'Site', state: 'up', ping: 42, uptime24: 1 });
    expect(r.services[1]).toMatchObject({ name: 'API', state: 'down', ping: null, uptime24: 0.5 });
    expect(r.services[1]!.beats).toEqual([
      { t: '2026-12-12 10:00:00', s: 'up', p: 12 },
      { t: '2026-12-12 10:01:00', s: 'down', p: null },
    ]);

    const calls = fetch.mock.calls.length;
    t = 30_000;
    await svc.get();
    expect(fetch.mock.calls.length).toBe(calls); // still cached
    t = 61_000;
    await svc.get();
    expect(fetch.mock.calls.length).toBeGreaterThan(calls);
  });

  it('serves /api/status, and 503 when Kuma is down or not configured', async () => {
    const ok = createApp({
      mailer: { send: vi.fn() },
      status: createStatusService({ kumaUrl: 'http://kuma', slug: 'portfolio', fetch: kuma() }),
    });
    const res = await ok.request('/api/status');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('max-age=60');
    expect((await res.json()).services).toHaveLength(2);

    vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = createApp({
      mailer: { send: vi.fn() },
      status: createStatusService({
        kumaUrl: 'http://kuma',
        slug: 'portfolio',
        fetch: async () => new Response('', { status: 500 }),
      }),
    });
    expect((await broken.request('/api/status')).status).toBe(503);
    expect((await createApp({ mailer: { send: vi.fn() } }).request('/api/status')).status).toBe(
      503,
    );
  });
});
