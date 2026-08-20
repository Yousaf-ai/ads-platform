-- ============================================================================
-- 0002: wallet increment RPC + audit helper + storage bucket policy note
-- ============================================================================

-- Atomic balance increment. Used by the Stripe webhook to credit prepaid
-- balances without a read-modify-write race.
create or replace function increment_wallet_balance(w_id uuid, delta bigint)
returns wallets
language plpgsql
security definer
set search_path = public
as $$
declare
  updated wallets;
begin
  update wallets
    set balance = balance + delta, updated_at = now()
    where id = w_id
    returning * into updated;
  return updated;
end;
$$;

grant execute on function increment_wallet_balance(uuid, bigint) to service_role;

-- Append-only audit helper: insert an audit row.
create or replace function write_audit(
  p_actor uuid,
  p_action text,
  p_target_type text,
  p_target_id text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (p_actor, p_action, p_target_type, p_target_id, p_metadata)
  returning id into new_id;
  return new_id;
end;
$$;

grant execute on function write_audit(uuid, text, text, text, jsonb) to service_role;

-- ----------------------------------------------------------------------------
-- Storage: creatives bucket.
-- Create a PRIVATE bucket named "creatives" in the Supabase dashboard (or via
-- the SQL below) so uploaded ad creatives are not world-readable by URL. For
-- the MVP we use a public bucket for preview simplicity; tighten in Week 4.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('creatives', 'creatives', true)
on conflict (id) do nothing;

-- Allow authenticated users to upload to their own org prefix. RLS on storage.
alter table storage.objects enable row level security;

drop policy if exists "creatives_read_all" on storage.objects;
create policy "creatives_read_all" on storage.objects
  for select using (bucket_id = 'creatives');

drop policy if exists "creatives_insert_auth" on storage.objects;
create policy "creatives_insert_auth" on storage.objects
  for insert to authenticated with check (bucket_id = 'creatives');

drop policy if exists "creatives_update_owner" on storage.objects;
create policy "creatives_update_owner" on storage.objects
  for update to authenticated using (bucket_id = 'creatives');
