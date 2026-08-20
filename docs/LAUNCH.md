# Launch checklist — MVP in 1–3 countries

Target: US, UK, CA (Stripe-supported, lighter compliance). Everything else is expansion (see plan, phases e1–e5).

## Accounts to create (free tiers are enough for dev)
1. **Supabase** — https://supabase.com → create project (pick a region close to your users).
   - Project Settings → API: copy `Project URL`, `anon` key, `service_role` key.
   - SQL Editor → run `infra/supabase/migrations/0001_init.sql`, then `0002_wallet_rpc_storage.sql`, then `0003_events.sql`.
   - Authentication → Providers: enable Email + Google.
   - Authentication → MFA: enable TOTP.
   - Storage: confirm the `creatives` bucket exists (created by migration 0002).
2. **Stripe** — https://dashboard.stripe.com (use test mode first).
   - Developers → API keys: copy `secret key` + `publishable key`.
   - Developers → Webhooks: add `https://<your-domain>/api/stripe/webhook` and `.../api/stripe/connect-webhook`.
   - Connect → Settings: enable Express accounts.
3. **Upstash** — https://upstash.com → create a Redis (REST) database.
   - Copy `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
4. **Vercel** — import the repo, set env vars (see `apps/web/.env.example`), deploy.

## Environment variables (Vercel project settings)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_CONNECT_CLIENT_ID=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
NEXT_PUBLIC_APP_URL=https://your-domain.com
SENTRY_DSN=
SDK_SECRET_<app_id>=   # one per approved publisher app
```

## Smoke test (end-to-end)
1. Sign up as an advertiser → create a campaign → upload a creative (auto pending_review).
2. Sign up as an admin → approve the campaign (moderation queue) → it becomes active.
3. Sign up as a publisher → register an app (pending_review) → admin approves it.
4. As the publisher, create a placement → note the placement id + app id + SDK secret.
5. Add funds to the advertiser wallet via Stripe Checkout (test card 4242 4242 4242 4242).
6. Call `POST /api/ads/request` with the SDK (or curl) → confirm an ad is returned.
7. Fire the impression + click tracking endpoints → confirm rows in `impressions`/`clicks`.
8. As admin, queue a payout for the publisher → approve it → confirm a Stripe transfer (test mode).

## Go-live gates
- All items in `docs/SECURITY.md` checked.
- Privacy policy + terms + ad policy matrix published.
- Pen test / focused security review complete with fixes applied.
- Monitoring + on-call ready.
