export interface RateLimiter {
  /** Records a hit for `key`; returns false when the key is over its limit. */
  hit(key: string, now: number): boolean;
}

/**
 * Fixed-window, in-memory limiter. Good enough for a single-instance contact form;
 * swap for Redis if the API ever runs on several replicas.
 */
export function createRateLimiter({
  limit,
  windowMs,
}: {
  limit: number;
  windowMs: number;
}): RateLimiter {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    hit(key, now) {
      // Opportunistic cleanup so the map can't grow forever.
      if (hits.size > 10_000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      entry.count += 1;
      return entry.count <= limit;
    },
  };
}
