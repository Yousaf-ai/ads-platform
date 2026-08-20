/**
 * Shared domain types. These mirror the Supabase schema in
 * `infra/supabase/migrations/`. Keep them in sync.
 */

export type UserRole = "advertiser" | "publisher" | "admin";

export type Currency = "USD" | "GBP" | "EUR" | "CAD";

export type CampaignObjective =
  | "app_installs"
  | "website_traffic"
  | "conversions"
  | "video_views";

export type BidStrategy = "cpc" | "cpm" | "ocpm";

export type CampaignStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "paused"
  | "active"
  | "completed"
  | "archived";

export type AdFormat = "image" | "video" | "html5";

export type AppPlatform = "web" | "ios" | "android";

export type PlacementType =
  | "banner"
  | "interstitial"
  | "rewarded"
  | "native";

export type PayoutStatus =
  | "pending"
  | "in_review"
  | "approved"
  | "paid"
  | "failed"
  | "reversed";

export interface Profile {
  id: string; // auth.users.id
  email: string;
  role: UserRole;
  full_name: string | null;
  country: string | null; // ISO-3166 alpha-2
  default_currency: Currency;
  mfa_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  default_currency: Currency;
  country: string | null;
  created_at: string;
}

export interface OrgMember {
  org_id: string;
  user_id: string;
  role: "owner" | "admin" | "member";
  created_at: string;
}

export interface Campaign {
  id: string;
  org_id: string;
  name: string;
  objective: CampaignObjective;
  status: CampaignStatus;
  bid_strategy: BidStrategy;
  target_cpc: number | null;
  target_cpm: number | null;
  daily_budget: number;
  lifetime_budget: number | null;
  currency: Currency;
  start_at: string | null;
  end_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Ad {
  id: string;
  campaign_id: string;
  format: AdFormat;
  creative_url: string;
  click_url: string;
  headline: string | null;
  body: string | null;
  cta: string | null;
  status: "pending_review" | "approved" | "rejected" | "paused";
  created_at: string;
}

export interface TargetingRule {
  id: string;
  campaign_id: string;
  dimension: "geo" | "os" | "device" | "language" | "interest";
  operator: "in" | "not_in";
  values: string[];
}

export interface PublisherApp {
  id: string;
  org_id: string;
  name: string;
  platform: AppPlatform;
  bundle_or_domain: string; // app bundle id or site domain
  status: "pending_review" | "approved" | "rejected" | "suspended";
  sdk_key: string; // public placement key
  sdk_secret_hash: string; // HMAC verification key hash
  created_at: string;
}

export interface Placement {
  id: string;
  app_id: string;
  name: string;
  type: PlacementType;
  floor_cpm: number;
  is_active: boolean;
  created_at: string;
}

export interface Wallet {
  id: string;
  org_id: string;
  balance: number; // advertiser prepaid balance, in currency minor units
  currency: Currency;
  updated_at: string;
}

export interface Payout {
  id: string;
  org_id: string;
  amount: number; // minor units
  currency: Currency;
  status: PayoutStatus;
  period_start: string;
  period_end: string;
  stripe_transfer_id: string | null;
  created_at: string;
  approved_by: string | null;
}

export interface FraudFlag {
  id: string;
  subject_type: "publisher_app" | "placement" | "campaign" | "user";
  subject_id: string;
  reason: string;
  severity: "low" | "medium" | "high";
  resolved: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
