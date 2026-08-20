# Security hardening checklist (pre-launch)

This is the operational checklist for going live in the 1–3 launch countries (US, UK, CA). Code-level controls are implemented; the items below require configuration or a human step before launch.

## Secrets & configuration
- [ ] All secrets live in Vercel project env + Supabase Vault. None committed to the repo.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is only used in server code (Route Handlers, Server Actions, edge). Verified not bundled into client.
- [ ] Stripe keys: `STRIPE_SECRET_KEY` (server), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (client), `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_CLIENT_ID`.
- [ ] Upstash Redis REST URL + token configured for pacing/rate limits.
- [ ] Per-app SDK secrets set as `SDK_SECRET_<app_id>` env vars (rotation plan documented).
- [ ] Pre-commit secret scanning enabled (gitleaks) — add to CI.

## Supabase
- [ ] RLS enabled on every table (verified by migration `0001` + `0003`).
- [ ] Service-role key not exposed to the browser (anon key only on client).
- [ ] Storage bucket `creatives` created; policies from migration `0002` applied.
- [ ] Auth providers enabled: Email (with secure password policy) + Google OAuth.
- [ ] MFA (TOTP) enabled in Supabase Auth settings for money-handling accounts.
- [ ] Email confirmation required for signup.

## Stripe
- [ ] Webhook endpoints registered:
  - `POST /api/stripe/webhook` (billing) — events: `checkout.session.completed`
  - `POST /api/stripe/connect-webhook` (Connect) — events: `account.updated`, `transfer.created`, `transfer.reversed`
- [ ] Webhook signing secrets set in env.
- [ ] Stripe Radar enabled for payment fraud.
- [ ] Stripe Tax enabled for VAT/GST on advertiser charges (launch countries).

## Application security
- [ ] CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy set (middleware + next.config headers).
- [ ] All mutations go through Server Actions / Route Handlers with Zod validation (`lib/validation.ts`).
- [ ] Sandboxed iframes for creative rendering (`components/ads/creative-preview.tsx`, SDK `renderAd`).
- [ ] HMAC-signed SDK requests verified on the edge ad route in production.
- [ ] Audit log writes for: wallet.funded, payout.approved, payout.queued, campaign.approved/rejected, app.approved/rejected, transfer.*.

## Fraud
- [ ] `lib/fraud.ts` rules wired into the impression/click pipeline (per-IP velocity, impossible-click, geo-mismatch, bot UA).
- [ ] Fraud flags surface in the admin Fraud review queue.
- [ ] Auto-refund path documented (spend ledger reversal on high-severity flags).

## Compliance (launch countries)
- [ ] Privacy policy + terms of service published (per country as needed).
- [ ] GDPR/CCPA consent banner present (SDK consent dialog; site banner for marketing).
- [ ] Data export + data deletion endpoints reachable for users.
- [ ] Sanctions screening: Stripe handles; document the OFAC stance.
- [ ] Ad policy matrix published (restricted verticals per country: gambling, alcohol, pharma, crypto, political, weapons).

## Observability & incident response
- [ ] Sentry DSN configured; error alerting on.
- [ ] Vercel Analytics + Datadog (or equivalent) for the ad serving endpoint latency/error rates.
- [ ] Incident response runbook: how to revoke keys, freeze a publisher/advertiser, pause all serving, and notify customers.
- [ ] On-call rotation defined.

## Pre-launch verification
- [ ] Focused security review / pen test of: auth, RLS, ad serving, creative sandbox, payouts, webhooks.
- [ ] Load test the ad serving endpoint to confirm <200ms p95 at expected QPS.
- [ ] Dry-run a full cycle: advertiser funds wallet → campaign approved → ad serves on a publisher placement → impression/click recorded → publisher payout queued → admin approves → Stripe transfer succeeds.
