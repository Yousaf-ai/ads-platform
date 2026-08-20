import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Edge-compatible Supabase client (service role, bypasses RLS). Use in Edge
 * Route Handlers where `next/headers` cookies() is unavailable. Server-only.
 */
export function getEdgeClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
