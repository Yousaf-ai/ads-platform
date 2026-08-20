# Ads Platform

A self-serve ad network. Advertisers create campaigns on the platform; their ads are served across third-party publisher apps, websites, and games that integrate the SDK. Publishers earn revenue; the platform takes a configurable revenue share.

## Stack

- **Monorepo**: Turborepo + pnpm
- **Web app**: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui
- **Auth + DB**: Supabase (Postgres, Auth, Row Level Security, Storage)
- **Payments**: Stripe (advertiser prepay) + Stripe Connect (publisher payouts)
- **Edge ad serving**: Vercel Edge Functions
- **Cache / pacing / rate limits**: Upstash Redis
- **i18n**: next-intl with locale routing

## Structure

```
apps/
  web/            Next.js App Router (advertiser + publisher + admin dashboards)
packages/
  shared/         shared types, supabase client, env, utils
infra/
  supabase/       migrations, RLS policies, seed
```

## Getting started

This MVP requires free-tier accounts on Supabase, Vercel, Stripe, and Upstash. No paid keys are required for local development.

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy env and fill in keys:
   ```bash
   cp apps/web/.env.example apps/web/.env.local
   ```
3. Apply the database schema + RLS to Supabase:
   ```bash
   pnpm db:push
   ```
4. Run the dev server:
   ```bash
   pnpm dev
   ```

## Roles

- `advertiser` — creates campaigns, uploads creatives, funds a prepay wallet, views stats
- `publisher` — registers apps/sites/games, configures placements, earns revenue, receives payouts via Stripe Connect
- `admin` — reviews campaigns/publishers, handles fraud, approves payouts

All data access is enforced by Supabase Row Level Security scoped to `auth.uid()` and organization membership.

## Launch strategy

Secure MVP live in 1–3 Stripe-supported, lighter-compliance countries (US, UK, CA), then phased country-by-country expansion (EU with GDPR/DSA, iOS SKAdNetwork + MMP, non-Stripe payout rails, OpenRTB/ads.txt, native SDKs).
