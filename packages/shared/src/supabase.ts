import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type { SupabaseClient };

/**
 * Browser-side Supabase client. Uses the anon key + RLS — safe to ship to the
 * client. Per-request instances are created in Server Components / Route
 * Handlers via `createServerClient`.
 */
export function createBrowserClient(
  supabaseUrl: string,
  supabaseAnonKey: string
): SupabaseClient {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

/**
 * Server-side Supabase client using the service role key. BYPASSES RLS.
 * NEVER import this into client code. Only use in Route Handlers / Server
 * Actions / migrations where elevated access is required and inputs are
 * validated. Prefer the anon-key server client with the user's session for
 * normal data access.
 */
export function createServiceClient(
  supabaseUrl: string,
  serviceRoleKey: string
): SupabaseClient {
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
