-- ============================================================================
-- 0003: event tables (impressions, clicks, conversions) for ad serving
-- High-volume, append-only. Partition by month in production (Week 4 / scale).
-- No RLS — written by the service-role edge client; read by admins only.
-- ============================================================================

create table impressions (
  id bigint generated always as identity primary key,
  auction_id text not null,
  ad_id uuid not null,
  campaign_id uuid not null,
  placement_id uuid not null,
  created_at timestamptz not null default now()
);
create index on impressions (created_at);
create index on impressions (campaign_id, created_at);
create index on impressions (placement_id, created_at);
create index on impressions (auction_id);

create table clicks (
  id bigint generated always as identity primary key,
  auction_id text not null,
  ad_id uuid not null,
  campaign_id uuid not null,
  placement_id uuid not null,
  created_at timestamptz not null default now()
);
create index on clicks (created_at);
create index on clicks (campaign_id, created_at);
create index on clicks (placement_id, created_at);

create table conversions (
  id bigint generated always as identity primary key,
  click_id text,
  auction_id text,
  ad_id uuid,
  campaign_id uuid,
  event text not null,
  value numeric(12,2),
  created_at timestamptz not null default now()
);
create index on conversions (campaign_id, created_at);
create index on conversions (event, created_at);

-- Admins can read events for analytics; nobody else (service role writes).
alter table impressions enable row level security;
alter table clicks enable row level security;
alter table conversions enable row level security;

create policy impressions_admin_select on impressions
  for select using (is_admin());
create policy clicks_admin_select on clicks
  for select using (is_admin());
create policy conversions_admin_select on conversions
  for select using (is_admin());
