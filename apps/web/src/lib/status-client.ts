/** Browser-side reader for /api/status, shared by the footer HP bar and the status page. */

export type ServiceState = 'up' | 'down' | 'pending' | 'maintenance' | 'unknown';

export interface StatusReport {
  ok: true;
  updatedAt: string;
  state: ServiceState;
  uptime30: number | null;
  services: {
    name: string;
    state: ServiceState;
    ping: number | null;
    uptime24: number | null;
    uptime30: number | null;
    beats: { t: string; s: ServiceState; p: number | null }[];
  }[];
}

let pending: Promise<StatusReport | null> | undefined;

/** One request per page, whoever asks first. Resolves to null when monitoring is unavailable. */
export const loadStatus = () =>
  (pending ??= fetch('/api/status', { headers: { Accept: 'application/json' } })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: StatusReport | null) => (data?.ok && data.services.length ? data : null))
    .catch(() => null));

/** HP colour band for an uptime ratio. */
export const hpLevel = (uptime: number | null) =>
  uptime === null ? 'unknown' : uptime >= 0.995 ? 'good' : uptime >= 0.98 ? 'warn' : 'bad';

export const formatPct = (uptime: number | null, lang: string) => {
  if (uptime === null) return '–';
  const n = (uptime * 100).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    maximumFractionDigits: 2,
  });
  return lang === 'fr' ? `${n} %` : `${n}%`;
};

/** Kuma stores heartbeat times in UTC as "YYYY-MM-DD HH:mm:ss". */
export const parseKumaTime = (t: string) => new Date(t.replace(' ', 'T') + 'Z');

/** Fill a row of HP cells: `filled` cells out of the element's children get data-on. */
export function paintHpBar(bar: HTMLElement, uptime: number | null) {
  const cells = [...bar.children] as HTMLElement[];
  const filled = uptime === null ? 0 : Math.round(uptime * cells.length);
  cells.forEach((cell, i) => cell.toggleAttribute('data-on', i < filled));
  bar.dataset.level = hpLevel(uptime);
  bar.hidden = false;
}
