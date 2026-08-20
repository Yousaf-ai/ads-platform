/**
 * Platform roles. Stored on `profiles.role` and enforced via Supabase RLS.
 * Keep this in sync with the `user_role` enum in the Supabase migration.
 */
export const ROLES = ["advertiser", "publisher", "admin"] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Default role assigned at signup. Users can hold additional org memberships. */
export const DEFAULT_ROLE: Role = "advertiser";

/**
 * Launch countries for the MVP. Stripe-supported, lighter compliance.
 * Expansion countries are added via the `supported_countries` table + admin UI.
 */
export const LAUNCH_COUNTRIES = ["US", "GB", "CA"] as const;
export type LaunchCountry = (typeof LAUNCH_COUNTRIES)[number];
