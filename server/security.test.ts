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

import { checkSignup } from './security.ts';

test('checkSignup accepts a normal sign-up and cleans it', () => {
  const r = checkSignup({ email: '  Sam@Example.com ', password: 'hunter22' });
  assert.deepEqual(r, { ok: true, email: 'sam@example.com', username: 'sam', password: 'hunter22' });
});
test('checkSignup keeps a given username, trimmed and capped', () => {
  const r = checkSignup({ email: 'a@b.co', password: 'secret1', username: '  ' + 'x'.repeat(80) });
  assert.equal(r.ok && r.username.length, 50);
});
test('checkSignup refuses missing, non-text and bad values', () => {
  for (const body of [undefined, {}, { email: 'a@b.co' }, { password: 'secret1' }, { email: ['a@b.co'], password: 'secret1' },
    { email: 'a@b.co', password: 123456 }, { email: 'not-an-email', password: 'secret1' }, { email: 'a@b.co', password: '12345' },
    { email: 'a@b.co', password: 'x'.repeat(201) }]) {
    assert.equal(checkSignup(body).ok, false, JSON.stringify(body));
  }
});

import { normalizeEmail } from './security.ts';

test('login email is cleaned the same way as sign-up (trailing space, capitals)', () => {
  const signup = checkSignup({ email: 'Owner@Example.com ', password: 'hunter22' });
  assert.ok(signup.ok);
  for (const typed of ['owner@example.com ', ' OWNER@example.com', 'Owner@Example.com\t']) {
    assert.equal(normalizeEmail(typed), signup.email);
  }
});
test('normalizeEmail turns non-text values into an empty string', () => {
  for (const v of [undefined, null, 42, ['a@b.co'], { email: 'a@b.co' }]) assert.equal(normalizeEmail(v), '');
});
