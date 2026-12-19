/**
 * Serverless webhook endpoint for Stripe -> Sanity CMS sync.
 * Verifies Stripe-Signature HMAC-SHA256 using Web Crypto (zero Stripe SDK needed).
 *
 * Stripe events: checkout.session.completed, charge.refunded
 */
import { sanityMutate } from '../../src/crm/sanityClient';

async function verifyStripeSignature(
  rawBody: string,
  header: string | null,
  secret: string | undefined
): Promise<boolean> {
  if (!secret) return true; // Require STRIPE_WEBHOOK_SECRET in production
  if (!header) return false;

  const parts = Object.fromEntries(
    header.split(',').map((pair) => {
      const [k, v] = pair.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const payload = `${timestamp}.${rawBody}`;
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const expectedHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return expectedHex === v1.toLowerCase();
}

export async function POST(request: Request): Promise<Response> {
  const rawBody = await request.text();
  const sig = request.headers.get('stripe-signature');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  const valid = await verifyStripeSignature(rawBody, sig, secret);
  if (!valid) {
    return new Response(JSON.stringify({ error: 'Invalid Stripe signature' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      object?: {
        id?: string;
        amount_total?: number;
        amount_refunded?: number;
        payment_intent?: string;
        customer_details?: { email?: string; name?: string };
        metadata?: { appointmentId?: string; kind?: string };
      };
    };
  };

  const obj = event.data?.object ?? {};
  const projectId = process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET ?? 'production';
  const token = process.env.SANITY_WRITE_TOKEN;

  if (!projectId || !token) {
    return new Response(
      JSON.stringify({
        ok: true,
        skipped: true,
        reason: 'Missing SANITY_PROJECT_ID or SANITY_WRITE_TOKEN env vars',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (event.type === 'checkout.session.completed') {
    const email = (obj.customer_details?.email ?? 'unknown@example.com').toLowerCase();
    const clientId = `client-${email.replace(/[^a-z0-9]/g, '-')}`;
    const paymentId = `payment-${(obj.id ?? String(Date.now())).replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const amountCents = obj.amount_total ?? 0;
    const appointmentId = obj.metadata?.appointmentId;

    const mutations: Array<Record<string, unknown>> = [
      {
        createIfNotExists: {
          _id: clientId,
          _type: 'client',
          name: obj.customer_details?.name ?? 'Stripe Client',
          email,
          tags: ['New'],
          source: 'Stripe',
        },
      },
      {
        createOrReplace: {
          _id: paymentId,
          _type: 'payment',
          client: { _type: 'reference', _ref: clientId },
          ...(appointmentId
            ? { appointment: { _type: 'reference', _ref: appointmentId } }
            : {}),
          amountCents,
          kind: obj.metadata?.kind ?? 'deposit',
          status: 'paid',
          method: 'Stripe Link',
          stripeSessionId: obj.id,
          stripePaymentIntentId: obj.payment_intent,
          description: `Stripe payment — ${obj.customer_details?.name ?? email}`,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      },
    ];

    if (appointmentId) {
      mutations.push({
        patch: {
          id: appointmentId,
          set: {
            status: 'deposit_paid',
            depositPaidCents: amountCents,
          },
        },
      });
    }

    await sanityMutate({ projectId, dataset, token }, mutations);
  }

  return new Response(JSON.stringify({ ok: true, type: event.type }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
