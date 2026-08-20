# Supabase setup

## Applying the schema

The schema and RLS policies live in `migrations/0001_init.sql`.

### Option A — Supabase dashboard (fastest for MVP)
1. Create a project at https://supabase.com (free tier).
2. Project Settings → API: copy `Project URL`, `anon` key, `service_role` key.
3. SQL Editor → New query → paste the contents of `migrations/0001_init.sql` → Run.
4. Authentication → Providers: enable Email and Google.
5. (Optional) Authentication → MFA: enable TOTP.

### Option B — Supabase CLI
```bash
supabase init   # once, in apps/web
supabase db push
```

## What the migration creates

- Enums: `user_role`, `currency_code`, `campaign_objective`, `bid_strategy`,
  `campaign_status`, `ad_format`, `ad_status`, `app_platform`, `placement_type`,
  `app_status`, `payout_status`, `org_member_role`, `targeting_dimension`
- Tables: `profiles`, `organizations`, `org_members`, `campaigns`, `ads`,
  `targeting_rules`, `publisher_apps`, `placements`, `wallets`, `payouts`,
  `connect_accounts`, `invoices`, `fraud_flags`, `audit_log`
- Row Level Security on every table, scoped to `auth.uid()` + org membership
  via `is_org_member()`; admin bypass via `is_admin()`
- A trigger that auto-creates a `profiles` row on signup
- Append-only `audit_log` (no update/delete RLS policies)

## RLS principles

- The browser client uses the **anon key** + RLS. It can only read/write rows
  the signed-in user owns or belongs to (via org membership).
- The **service role key** bypasses RLS and is only used server-side in Route
  Handlers / Server Actions / migrations, always after Zod input validation.
- `fraud_flags` and `audit_log` are admin-only; publishers/advertisers never
  see their own flags or audit entries.
