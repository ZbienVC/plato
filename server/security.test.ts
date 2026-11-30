import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveJwtSecret, createRateLimiter } from './security.ts';

test('production without secret refuses', () => {
  assert.throws(() => resolveJwtSecret({ NODE_ENV: 'production' }));
});
test('production with dev default refuses', () => {
  assert.throws(() => resolveJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'plato-dev-secret-change-in-prod' }));
});
test('production with real secret works', () => {
  assert.equal(resolveJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'abc123' }), 'abc123');
});
test('development falls back', () => {
  assert.ok(resolveJwtSecret({}).length > 0);
});
test('rate limiter blocks after max and resets', () => {
  const rl = createRateLimiter(3, 1000);
  assert.ok(rl.allow('a', 0) && rl.allow('a', 1) && rl.allow('a', 2));
  assert.equal(rl.allow('a', 3), false);
  assert.ok(rl.allow('b', 3));
  assert.ok(rl.allow('a', 1001));
});
