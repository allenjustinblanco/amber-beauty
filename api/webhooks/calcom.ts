/**
 * Serverless webhook endpoint for Cal.com -> Sanity CMS sync.
 * Compatible with Web Standard Request/Response (Cloudflare Pages, Vercel Edge, Netlify Functions).
 *
 * Cal.com triggers: BOOKING_CREATED, BOOKING_RESCHEDULED, BOOKING_CANCELLED
 */
import { sanityMutate } from '../../src/crm/sanityClient';

async function verifyCalcomSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined
): Promise<boolean> {
  if (!secret) return true; // Require CALCOM_WEBHOOK_SECRET in production
  if (!signatureHeader) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  const expectedHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return signatureHeader.toLowerCase() === expectedHex;
}

export async function POST(request: Request): Promise<Response> {
  const rawBody = await request.text();
  const sig = request.headers.get('x-cal-signature-256');
  const secret = process.env.CALCOM_WEBHOOK_SECRET;

  const valid = await verifyCalcomSignature(rawBody, sig, secret);
  if (!valid) {
    return new Response(JSON.stringify({ error: 'Invalid Cal.com signature' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const event = JSON.parse(rawBody) as {
    triggerEvent?: string;
    payload?: {
      uid?: string;
      title?: string;
      startTime?: string;
      location?: string;
      attendees?: Array<{ name?: string; email?: string; timeZone?: string }>;
      responses?: Record<string, { value?: string }>;
    };
  };

  const payload = event.payload ?? {};
  const attendee = payload.attendees?.[0] ?? {};
  const bookingUid = payload.uid ?? `cal-${Date.now()}`;
  const clientEmail = (attendee.email ?? 'unknown@example.com').toLowerCase();
  const clientId = `client-${clientEmail.replace(/[^a-z0-9]/g, '-')}`;
  const aptId = `appointment-${bookingUid.replace(/[^a-zA-Z0-9_-]/g, '')}`;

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

  const mutations: Array<Record<string, unknown>> = [];

  if (event.triggerEvent === 'BOOKING_CANCELLED') {
    mutations.push({
      patch: {
        id: aptId,
        set: { status: 'cancelled' },
      },
    });
  } else {
    const start = payload.startTime ? new Date(payload.startTime) : new Date();
    const dateIso = start.toISOString().slice(0, 10);
    const timeLabel = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });

    mutations.push({
      createIfNotExists: {
        _id: clientId,
        _type: 'client',
        name: attendee.name ?? 'New Client',
        email: clientEmail,
        tags: ['New'],
        source: 'Cal.com',
        notes: payload.responses?.notes?.value ?? '',
      },
    });

    mutations.push({
      createOrReplace: {
        _id: aptId,
        _type: 'appointment',
        client: { _type: 'reference', _ref: clientId },
        date: dateIso,
        time: timeLabel,
        location: payload.location ?? 'Studio',
        status: event.triggerEvent === 'BOOKING_RESCHEDULED' ? 'confirmed' : 'inquiry',
        calcomBookingId: bookingUid,
        notes: payload.title ?? '',
      },
    });
  }

  await sanityMutate({ projectId, dataset, token }, mutations);

  return new Response(JSON.stringify({ ok: true, bookingUid, trigger: event.triggerEvent }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
