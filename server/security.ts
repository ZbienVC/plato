/**
 * Small security helpers. No third-party imports so they can be tested alone.
 */

const DEV_JWT_SECRET = 'plato-dev-secret-change-in-prod';

/** Returns the JWT secret, or throws in production if it is missing or the dev default. */
export function resolveJwtSecret(env: Record<string, string | undefined>): string {
  const secret = (env.JWT_SECRET || '').trim();
  const isProd = env.NODE_ENV === 'production';
  if (isProd && (!secret || secret === DEV_JWT_SECRET)) {
    throw new Error(
      'Refusing to start in production: JWT_SECRET is missing or is the built-in dev default. Set JWT_SECRET to a long random string.'
    );
  }
  return secret || DEV_JWT_SECRET;
}

export interface RateLimiter {
  /** Returns true if this key may try, false if it is over the limit. */
  allow(key: string, now?: number): boolean;
}

/** Fixed-window per-key limiter, held in memory. Old windows are pruned. */
export function createRateLimiter(max: number, windowMs: number): RateLimiter {
  const hits = new Map<string, { count: number; resetAt: number }>();
  let lastPrune = 0;
  return {
    allow(key: string, now: number = Date.now()): boolean {
      if (now - lastPrune > windowMs) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
        lastPrune = now;
      }
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      entry.count += 1;
      return entry.count <= max;
    },
  };
}
