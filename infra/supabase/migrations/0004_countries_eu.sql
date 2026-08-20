-- ============================================================================
-- 0004: supported countries + EU compliance metadata
-- Drives the country rollout. A row must exist and be enabled for a country
-- to accept advertisers/publishers there. EU rows carry GDPR/DSA flags.
-- ============================================================================

create table supported_countries (
  code char(2) primary key,                 -- ISO-3166 alpha-2
  name text not null,
  region text not null,                     -- 'NA' | 'EU' | 'LATAM' | 'APAC' | 'MEA' | 'AFR'
  stripe_supported boolean not null default false,
  non_stripe_rail text,                     -- 'wise' | 'payoneer' | null
  gdpr boolean not null default false,      -- requires TCF v2 consent
  dsa boolean not null default false,       -- EU Digital Services Act applies
  ad_tax boolean not null default false,     -- local digital ad tax
  enabled boolean not null default false,
  created_at timestamptz not null default now()
);

alter table supported_countries enable row level security;
create policy countries_read_all on supported_countries for select using (true);
create policy countries_admin_write on supported_countries
  for all using (is_admin()) with check (is_admin());

-- Seed the MVP launch countries (enabled) + EU countries (disabled until cleared).
insert into supported_countries (code, name, region, stripe_supported, gdpr, dsa, ad_tax, enabled) values
  ('US', 'United States', 'NA', true,  false, false, false, true),
  ('GB', 'United Kingdom', 'NA', true,  true,  true,  true,  true),
  ('CA', 'Canada',        'NA', true,  false, false, false, true),
  -- EU (disabled until GDPR/DSA clearance)
  ('DE', 'Germany',       'EU', true,  true, true, true, false),
  ('FR', 'France',        'EU', true,  true, true, true, false),
  ('ES', 'Spain',         'EU', true,  true, true, true, false),
  ('IT', 'Italy',         'EU', true,  true, true, true, false),
  ('NL', 'Netherlands',   'EU', true,  true, true, false, false),
  ('IE', 'Ireland',       'EU', true,  true, true, false, false),
  ('PL', 'Poland',        'EU', true,  true, true, false, false),
  ('SE', 'Sweden',        'EU', true,  true, true, false, false)
on conflict (code) do nothing;

-- DSA ad transparency repository: every ad shown to EU users must be logged
-- here for the public ad library.
create table dsa_ad_repository (
  id bigint generated always as identity primary key,
  ad_id uuid not null,
  campaign_id uuid not null,
  advertiser_org_id uuid not null,
  first_shown timestamptz not null,
  last_shown timestamptz not null,
  targeting_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on dsa_ad_repository (campaign_id);
create index on dsa_ad_repository (advertiser_org_id);

alter table dsa_ad_repository enable row level security;
create policy dsa_admin_all on dsa_ad_repository
  for all using (is_admin()) with check (is_admin());
-- Public read for the ad library (EU DSA requirement):
create policy dsa_public_read on dsa_ad_repository for select using (true);
