# Amber Denise Beauty and Artistry Studio CRM — Free-Tier Setup Guide

Your GlossGenius-style CRM lives at **`/admin/`** (or `/amber-beauty/admin/` locally/on GitHub Pages). It works immediately in **demo mode** using `localStorage`, and connects cleanly to **free-tier** Cal.com, Stripe, and Sanity CMS whenever you're ready.

## 100% Free Tool Stack

| Layer | Tool | Cost |
| --- | --- | --- |
| Website & CRM UI | Astro + React (this repo) | $0 |
| Scheduling | **Cal.com** (Free individual plan) | $0/mo |
| Payments & Deposits | **Stripe** Payment Links | $0/mo (2.9% + 30¢ per paid transaction) |
| CMS / Database | **Sanity CMS** (Free tier) | $0/mo |
| Webhook Hosting | **Vercel Hobby** / **Netlify Free** / **Cloudflare Pages** | $0/mo |

> Note: GitHub Pages only serves static files, so webhook handlers in `api/webhooks/` need a free host like Vercel, Netlify, or Cloudflare Pages to receive live Cal.com and Stripe events.

---

## Step 1: Connect Cal.com (Free)
1. Create a free account at `https://cal.com`.
2. Create event types matching your services (`bridal-consultation`, `event-makeup`, `editorial-session`, `private-lesson`).
3. Put your booking URL into `src/config/site.ts` (`bookingUrl`).
4. In **Cal.com → Settings → Developer → Webhooks**, add:
   - URL: `https://YOUR-DOMAIN/api/webhooks/calcom`
   - Triggers: `BOOKING_CREATED`, `BOOKING_RESCHEDULED`, `BOOKING_CANCELLED`
   - Secret: generate one and save as `CALCOM_WEBHOOK_SECRET`.

## Step 2: Connect Stripe Deposits (Free)
1. Create a free Stripe account at `https://dashboard.stripe.com`.
2. Create a **Payment Link** for each service deposit (Bridal, Events, Photoshoot, Private Lessons).
3. Paste those links into `src/config/site.ts` (`depositUrl`) and the CRM **Services** tab.
4. In **Stripe Dashboard → Developers → Webhooks**, add:
   - URL: `https://YOUR-DOMAIN/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `charge.refunded`
   - Copy the signing secret (`whsec_...`) and save as `STRIPE_WEBHOOK_SECRET`.

## Step 3: Connect Sanity CMS (Free)
1. Create a free project at `https://www.sanity.io/manage`.
2. Copy the schemas from `sanity/schemas/` into your Sanity Studio project (or run `npm create sanity@latest` in a separate folder).
3. Create an API token with **Editor** permissions (server-only — never put it in client-side code).
4. Set `SANITY_PROJECT_ID`, `SANITY_DATASET=production`, and `SANITY_WRITE_TOKEN` in your hosting provider's environment variables.

## Testing Without Credentials
Open **`/admin/` → Integrations** and use the two simulator buttons:
- **Simulate Cal.com booking webhook** — creates a new client + appointment inquiry.
- **Simulate Stripe deposit webhook** — marks the next unpaid deposit as **Deposit Paid** and logs the transaction.

## Admin Lock Screen
The `/admin/` page is gated by a luxury passcode screen ([AdminGate.tsx](src/react/crm/AdminGate.tsx)) using SHA-256 hashing with a 12-hour device session and a **Lock studio** button in the sidebar.
- Default demo passcode: **`amber2026`**
- Change it by setting `PUBLIC_ADMIN_PASSWORD_HASH` (SHA-256 hex of your chosen passcode) in your host's environment variables.
- **Security note**: Because GitHub Pages is static-only, a client-side gate keeps casual visitors out, not determined attackers. Once deployed to **Cloudflare Pages**, **Vercel**, or **Netlify**, add server-side protection on `/admin/*` (e.g. Cloudflare Zero Trust Access free tier or Basic Auth middleware) before storing real client data.
