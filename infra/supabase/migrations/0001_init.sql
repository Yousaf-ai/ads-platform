-- ============================================================================
-- Ads Platform — initial schema
-- Run via Supabase SQL editor or `supabase db push`.
-- All tables use Row Level Security scoped to auth.uid() + org membership.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
create type user_role as enum ('advertiser', 'publisher', 'admin');
create type currency_code as enum ('USD', 'GBP', 'EUR', 'CAD');
create type campaign_objective as enum ('app_installs', 'website_traffic', 'conversions', 'video_views');
create type bid_strategy as enum ('cpc', 'cpm', 'ocpm');
create type campaign_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'paused', 'active', 'completed', 'archived');
create type ad_format as enum ('image', 'video', 'html5');
create type ad_status as enum ('pending_review', 'approved', 'rejected', 'paused');
create type app_platform as enum ('web', 'ios', 'android');
create type placement_type as enum ('banner', 'interstitial', 'rewarded', 'native');
create type app_status as enum ('pending_review', 'approved', 'rejected', 'suspended');
create type payout_status as enum ('pending', 'in_review', 'approved', 'paid', 'failed', 'reversed');
create type org_member_role as enum ('owner', 'admin', 'member');
create type targeting_dimension as enum ('geo', 'os', 'device', 'language', 'interest');

-- ----------------------------------------------------------------------------
-- Helper: is current user an admin?
-- ----------------------------------------------------------------------------
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- Helper: is current user a member of org $1?
-- ----------------------------------------------------------------------------
create or replace function is_org_member(org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from org_members where org_id = org and user_id = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- profiles — 1:1 with auth.users
-- ----------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role user_role not null default 'advertiser',
  full_name text,
  country char(2), -- ISO-3166 alpha-2
  default_currency currency_code not null default 'USD',
  mfa_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy profiles_self_select on profiles
  for select using (id = auth.uid());
create policy profiles_self_update on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_all on profiles
  for all using (is_admin()) with check (is_admin());

-- Auto-create a profile when a new auth user signs up.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles (id, email, role, default_currency)
  values (new.id, new.email, 'advertiser', 'USD')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ----------------------------------------------------------------------------
-- organizations
-- ----------------------------------------------------------------------------
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  default_currency currency_code not null default 'USD',
  country char(2),
  created_by uuid not null references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table organizations enable row level security;

create policy orgs_member_select on organizations
  for select using (is_org_member(id));
create policy orgs_member_insert on organizations
  for insert with check (created_by = auth.uid());
create policy orgs_member_update on organizations
  for update using (is_org_member(id)) with check (is_org_member(id));
create policy orgs_admin_all on organizations
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- org_members — membership join table
-- ----------------------------------------------------------------------------
create table org_members (
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role org_member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

alter table org_members enable row level security;

create policy org_members_self_or_member_select on org_members
  for select using (user_id = auth.uid() or is_org_member(org_id));
create policy org_members_owner_insert on org_members
  for insert with check (
    user_id = auth.uid()
    or exists (
      select 1 from org_members om
      where om.org_id = org_members.org_id
        and om.user_id = auth.uid()
        and om.role in ('owner', 'admin')
    )
    or is_admin()
  );

-- ----------------------------------------------------------------------------
-- campaigns
-- ----------------------------------------------------------------------------
create table campaigns (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  objective campaign_objective not null default 'website_traffic',
  status campaign_status not null default 'draft',
  bid_strategy bid_strategy not null default 'cpc',
  target_cpc numeric(12,4),
  target_cpm numeric(12,4),
  daily_budget numeric(12,2) not null default 0 check (daily_budget >= 0),
  lifetime_budget numeric(12,2) check (lifetime_budget is null or lifetime_budget >= 0),
  currency currency_code not null default 'USD',
  start_at timestamptz,
  end_at timestamptz,
  created_by uuid not null references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on campaigns (org_id);
create index on campaigns (status);

alter table campaigns enable row level security;

create policy campaigns_member_select on campaigns
  for select using (is_org_member(org_id));
create policy campaigns_member_write on campaigns
  for all using (is_org_member(org_id)) with check (is_org_member(org_id));
create policy campaigns_admin_all on campaigns
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- ads (creatives)
-- ----------------------------------------------------------------------------
create table ads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns(id) on delete cascade,
  format ad_format not null default 'image',
  creative_url text not null,
  click_url text not null,
  headline text,
  body text,
  cta text,
  status ad_status not null default 'pending_review',
  created_at timestamptz not null default now()
);

create index on ads (campaign_id);
create index on ads (status);

alter table ads enable row level security;

create policy ads_member_select on ads
  for select using (
    exists (
      select 1 from campaigns c
      where c.id = ads.campaign_id and is_org_member(c.org_id)
    )
  );
create policy ads_member_write on ads
  for all using (
    exists (
      select 1 from campaigns c
      where c.id = ads.campaign_id and is_org_member(c.org_id)
    )
  );
create policy ads_admin_all on ads
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- targeting_rules
-- ----------------------------------------------------------------------------
create table targeting_rules (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns(id) on delete cascade,
  dimension targeting_dimension not null,
  operator text not null default 'in' check (operator in ('in', 'not_in')),
  values text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index on targeting_rules (campaign_id);

alter table targeting_rules enable row level security;

create policy targeting_member_all on targeting_rules
  for all using (
    exists (
      select 1 from campaigns c
      where c.id = targeting_rules.campaign_id and is_org_member(c.org_id)
    )
  );

-- ----------------------------------------------------------------------------
-- publisher_apps
-- ----------------------------------------------------------------------------
create table publisher_apps (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  platform app_platform not null,
  bundle_or_domain text not null,
  status app_status not null default 'pending_review',
  sdk_key text not null unique default encode(gen_random_bytes(16), 'hex'),
  sdk_secret_hash text not null, -- store hash, never plaintext
  created_at timestamptz not null default now()
);

create index on publisher_apps (org_id);
create index on publisher_apps (status);

alter table publisher_apps enable row level security;

create policy apps_member_all on publisher_apps
  for all using (is_org_member(org_id)) with check (is_org_member(org_id));
create policy apps_admin_all on publisher_apps
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- placements
-- ----------------------------------------------------------------------------
create table placements (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references publisher_apps(id) on delete cascade,
  name text not null,
  type placement_type not null default 'banner',
  floor_cpm numeric(12,4) not null default 0 check (floor_cpm >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index on placements (app_id);

alter table placements enable row level security;

create policy placements_member_all on placements
  for all using (
    exists (
      select 1 from publisher_apps a
      where a.id = placements.app_id and is_org_member(a.org_id)
    )
  );

-- ----------------------------------------------------------------------------
-- wallets — advertiser prepaid balance (minor units)
-- ----------------------------------------------------------------------------
create table wallets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null unique references organizations(id) on delete cascade,
  balance bigint not null default 0, -- minor units
  currency currency_code not null default 'USD',
  updated_at timestamptz not null default now()
);

alter table wallets enable row level security;

create policy wallets_member_select on wallets
  for select using (is_org_member(org_id));
create policy wallets_admin_all on wallets
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- payouts — publisher payouts via Stripe Connect
-- ----------------------------------------------------------------------------
create table payouts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  amount bigint not null check (amount >= 0), -- minor units
  currency currency_code not null default 'USD',
  status payout_status not null default 'pending',
  period_start timestamptz not null,
  period_end timestamptz not null,
  stripe_transfer_id text,
  created_at timestamptz not null default now(),
  approved_by uuid references profiles(id) on delete set null
);

create index on payouts (org_id);
create index on payouts (status);

alter table payouts enable row level security;

create policy payouts_member_select on payouts
  for select using (is_org_member(org_id));
create policy payouts_admin_all on payouts
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- connect_accounts — Stripe Connect onboarding state per publisher org
-- ----------------------------------------------------------------------------
create table connect_accounts (
  org_id uuid primary key references organizations(id) on delete cascade,
  stripe_account_id text not null,
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  details_submitted boolean not null default false,
  country char(2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table connect_accounts enable row level security;

create policy connect_member_select on connect_accounts
  for select using (is_org_member(org_id));
create policy connect_admin_all on connect_accounts
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- invoices
-- ----------------------------------------------------------------------------
create table invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  stripe_invoice_id text unique,
  amount bigint not null,
  currency currency_code not null default 'USD',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table invoices enable row level security;

create policy invoices_member_select on invoices
  for select using (is_org_member(org_id));
create policy invoices_admin_all on invoices
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- fraud_flags
-- ----------------------------------------------------------------------------
create table fraud_flags (
  id uuid primary key default gen_random_uuid(),
  subject_type text not null check (subject_type in ('publisher_app','placement','campaign','user')),
  subject_id uuid not null,
  reason text not null,
  severity text not null default 'low' check (severity in ('low','medium','high')),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index on fraud_flags (subject_type, subject_id);
create index on fraud_flags (resolved);

alter table fraud_flags enable row level security;

-- Only admins see fraud flags (publishers/advertisers do not see their own).
create policy fraud_admin_all on fraud_flags
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- audit_log — append-only, all money + admin actions
-- ----------------------------------------------------------------------------
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index on audit_log (actor_id);
create index on audit_log (target_type, target_id);
create index on audit_log (created_at);

alter table audit_log enable row level security;

-- Admins can read; nobody can update/delete via RLS (append-only enforced by
-- no update/delete policies).
create policy audit_admin_select on audit_log
  for select using (is_admin());

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on profiles
  for each row execute function set_updated_at();
create trigger campaigns_updated_at before update on campaigns
  for each row execute function set_updated_at();
create trigger wallets_updated_at before update on wallets
  for each row execute function set_updated_at();
create trigger connect_accounts_updated_at before update on connect_accounts
  for each row execute function set_updated_at();
