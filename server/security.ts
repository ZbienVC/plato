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

/** Same minimum the sign-up form and the password reset route already use. */
export const MIN_PASSWORD_LENGTH = 6;

/**
 * Cleans an email the same way everywhere (sign-up, login, password reset):
 * trimmed and lower-cased. Anything that is not text becomes ''.
 */
export function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export type SignupInput =
  | { ok: true; email: string; username: string; password: string }
  | { ok: false; error: string };

/**
 * Checks a sign-up body before anything touches the database. Refuses
 * non-text values, an email without an @, a password under the minimum, and
 * overlong fields (bcrypt only reads the first 72 bytes of a password anyway).
 */
export function checkSignup(body: unknown): SignupInput {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.email !== 'string' || typeof b.password !== 'string') {
    return { ok: false, error: 'email and password required' };
  }
  const email = normalizeEmail(b.email);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address' };
  }
  if (b.password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }
  if (b.password.length > 200) {
    return { ok: false, error: 'password is too long' };
  }
  const rawName = typeof b.username === 'string' ? b.username.trim() : '';
  const username = (rawName || email.split('@')[0]).slice(0, 50);
  return { ok: true, email, username, password: b.password };
}
