/**
 * Decides how a Stripe webhook request is handled. No imports, so it can be
 * tested on its own.
 *
 * - Secret set: the stripe-signature header is required and checked.
 * - No secret, production: refuse. Stripe keeps retrying for days, so no
 *   event is lost once STRIPE_WEBHOOK_SECRET is set.
 * - No secret, local dev: accept unsigned test events.
 */
export type WebhookDecision =
  | { action: 'verify'; secret: string; signature: string }
  | { action: 'accept-unsigned' }
  | { action: 'reject'; status: number; error: string };

export function decideWebhook(
  env: Record<string, string | undefined>,
  signatureHeader: string | string[] | undefined
): WebhookDecision {
  const secret = (env.STRIPE_WEBHOOK_SECRET || '').trim();
  const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;

  if (secret) {
    if (!signature) return { action: 'reject', status: 400, error: 'missing stripe-signature header' };
    return { action: 'verify', secret, signature };
  }
  if (env.NODE_ENV === 'production') {
    return { action: 'reject', status: 503, error: 'webhook secret not configured' };
  }
  return { action: 'accept-unsigned' };
}
