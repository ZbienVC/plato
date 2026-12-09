// Run with: node --experimental-strip-types --test server/webhookGuard.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideWebhook } from './webhookGuard.ts';

test('secret set + signature: verify it', () => {
  assert.deepEqual(decideWebhook({ STRIPE_WEBHOOK_SECRET: 'whsec_x', NODE_ENV: 'production' }, 't=1,v1=abc'), {
    action: 'verify', secret: 'whsec_x', signature: 't=1,v1=abc',
  });
});

test('secret set but no signature header: reject (this was the free-premium hole)', () => {
  const d = decideWebhook({ STRIPE_WEBHOOK_SECRET: 'whsec_x', NODE_ENV: 'production' }, undefined);
  assert.equal(d.action, 'reject');
  assert.equal((d as any).status, 400);
  assert.equal(decideWebhook({ STRIPE_WEBHOOK_SECRET: 'whsec_x' }, '').action, 'reject');
});

test('no secret in production: reject', () => {
  const d = decideWebhook({ NODE_ENV: 'production' }, 't=1,v1=abc');
  assert.equal(d.action, 'reject');
  assert.equal((d as any).status, 503);
  assert.equal(decideWebhook({ NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: '   ' }, undefined).action, 'reject');
});

test('no secret in local dev: unsigned test events still work', () => {
  assert.deepEqual(decideWebhook({}, undefined), { action: 'accept-unsigned' });
  assert.deepEqual(decideWebhook({ NODE_ENV: 'development' }, undefined), { action: 'accept-unsigned' });
});

test('array header uses the first value', () => {
  const d = decideWebhook({ STRIPE_WEBHOOK_SECRET: 'whsec_x' }, ['sig1', 'sig2']);
  assert.equal(d.action, 'verify');
  assert.equal((d as any).signature, 'sig1');
});
