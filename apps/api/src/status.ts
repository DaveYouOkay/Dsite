/**
 * Server status for the site's "Server HP" bar and status page.
 *
 * Reads Uptime Kuma's PUBLIC status-page endpoints over the internal Docker network
 * (Kuma's admin is never exposed through the main domain), plus the public uptime badge
 * for the 30-day figure, which the status-page JSON doesn't include.
 */

export type ServiceState = 'up' | 'down' | 'pending' | 'maintenance' | 'unknown';

export interface StatusReport {
  ok: true;
  updatedAt: string;
  /** Worst current state across services. */
  state: ServiceState;
  /** Average 30-day uptime (0–1) across services, null if unknown. */
  uptime30: number | null;
  services: {
    name: string;
    state: ServiceState;
    ping: number | null;
    uptime24: number | null;
    uptime30: number | null;
    /** Last checks, oldest first (Kuma keeps the last 100 on its status page). */
    beats: { t: string; s: ServiceState; p: number | null }[];
  }[];
}

export interface StatusService {
  get(): Promise<StatusReport>;
}

interface KumaPage {
  publicGroupList?: { monitorList?: { id: number; name: string }[] }[];
}
interface KumaHeartbeats {
  heartbeatList?: Record<string, { status: number; time: string; ping: number | null }[]>;
  uptimeList?: Record<string, number>;
}

const STATES: ServiceState[] = ['down', 'up', 'pending', 'maintenance'];
const toState = (code: number | undefined): ServiceState => STATES[code ?? -1] ?? 'unknown';
const SEVERITY: ServiceState[] = ['down', 'pending', 'unknown', 'maintenance', 'up'];

/** Kuma's badge SVG ends with e.g. "<text …>99.97%</text>": pull the number out. */
export const parseUptimeBadge = (svg: string): number | null => {
  const matches = [...svg.matchAll(/>\s*(\d{1,3}(?:\.\d+)?)%\s*</g)];
  const last = matches.at(-1);
  return last ? Number(last[1]) / 100 : null;
};

export function createStatusService({
  kumaUrl,
  slug,
  fetch: doFetch = fetch,
  ttlMs = 60_000,
  now = Date.now,
}: {
  kumaUrl: string;
  slug: string;
  fetch?: typeof fetch;
  ttlMs?: number;
  now?: () => number;
}): StatusService {
  const base = kumaUrl.replace(/\/$/, '');
  let cache: { at: number; report: StatusReport } | undefined;

  const getJson = async <T>(path: string): Promise<T> => {
    const res = await doFetch(base + path, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`Kuma ${path}: HTTP ${res.status}`);
    return (await res.json()) as T;
  };
  const getUptime30 = async (id: number) => {
    try {
      const res = await doFetch(`${base}/api/badge/${id}/uptime/30d`, {
        signal: AbortSignal.timeout(4000),
      });
      return res.ok ? parseUptimeBadge(await res.text()) : null;
    } catch {
      return null;
    }
  };

  async function load(): Promise<StatusReport> {
    const [page, beats] = await Promise.all([
      getJson<KumaPage>(`/api/status-page/${slug}`),
      getJson<KumaHeartbeats>(`/api/status-page/heartbeat/${slug}`),
    ]);
    const monitors = (page.publicGroupList ?? []).flatMap((g) => g.monitorList ?? []);
    const uptimes30 = await Promise.all(monitors.map((m) => getUptime30(m.id)));

    const services = monitors.map((m, i) => {
      const list = beats.heartbeatList?.[m.id] ?? [];
      const last = list.at(-1);
      return {
        name: m.name,
        state: toState(last?.status),
        ping: last?.ping ?? null,
        uptime24: beats.uptimeList?.[`${m.id}_24`] ?? null,
        uptime30: uptimes30[i] ?? null,
        beats: list.map((b) => ({ t: b.time, s: toState(b.status), p: b.ping ?? null })),
      };
    });

    const known = services.map((s) => s.uptime30).filter((u): u is number => u !== null);
    const state =
      SEVERITY.find((level) => services.some((s) => s.state === level)) ??
      ('unknown' as ServiceState);

    return {
      ok: true,
      updatedAt: new Date(now()).toISOString(),
      state,
      uptime30: known.length ? known.reduce((a, b) => a + b, 0) / known.length : null,
      services,
    };
  }

  return {
    async get() {
      if (cache && now() - cache.at < ttlMs) return cache.report;
      const report = await load();
      cache = { at: now(), report };
      return report;
    },
  };
}
