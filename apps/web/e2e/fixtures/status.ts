/** /api/status payloads for the browser tests: the edge cases the live Kuma rarely shows. */
import type { ServiceState, StatusReport } from '../../src/lib/status-client';

const base = Date.parse('2026-01-15T12:00:00Z');

/** `n` heartbeats one minute apart, oldest first, in Kuma's "YYYY-MM-DD HH:mm:ss" UTC format. */
const beats = (n: number, stateAt: (i: number) => ServiceState = () => 'up') =>
  Array.from({ length: n }, (_, i) => ({
    t: new Date(base - (n - i) * 60_000).toISOString().replace('T', ' ').slice(0, 19),
    s: stateAt(i),
    p: 100 + (i % 7) * 13,
  }));

/** Kuma's maximum of 100 beats, a long unbreakable hostname, an outage on the newest beats. */
export const stress: StatusReport = {
  ok: true,
  updatedAt: new Date(base).toISOString(),
  state: 'down',
  uptime30: 0.98765,
  services: [
    { name: 'Site', state: 'up', ping: 42, uptime24: 1, uptime30: 0.99987, beats: beats(100) },
    {
      name: 'api.david-bezin.fr/api/v1/health',
      state: 'down',
      ping: 12345,
      uptime24: 0.91234,
      uptime30: 0.98765,
      beats: beats(100, (i) => (i >= 95 ? 'down' : i === 40 ? 'pending' : 'up')),
    },
    {
      name: 'Analytics-umami-self-hosted-instance-eu-west-2001:db8::ff00:42:8329',
      state: 'maintenance',
      ping: null,
      uptime24: null,
      uptime30: null,
      beats: beats(30, () => 'maintenance'),
    },
  ],
};

/** A dozen monitors, to check the list stays one column and nothing drifts. */
export const many: StatusReport = {
  ...stress,
  state: 'up',
  services: Array.from({ length: 12 }, (_, i) => ({
    name: `service-${i + 1}.internal.example`,
    state: 'up' as const,
    ping: 10 + i,
    uptime24: 1,
    uptime30: 0.999,
    beats: beats(100),
  })),
};
