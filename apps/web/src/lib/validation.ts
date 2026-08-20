import { z } from "zod";

/**
 * Shared Zod schemas for advertiser inputs. All mutations validate against
 * these before touching the database.
 */

export const campaignObjective = z.enum([
  "app_installs",
  "website_traffic",
  "conversions",
  "video_views",
]);
export const bidStrategy = z.enum(["cpc", "cpm", "ocpm"]);

export const createCampaignSchema = z.object({
  name: z.string().min(1).max(120),
  objective: campaignObjective,
  bidStrategy,
  targetCpc: z.number().positive().optional(),
  targetCpm: z.number().positive().optional(),
  dailyBudget: z.number().positive().max(1_000_000),
  lifetimeBudget: z.number().positive().max(100_000_000).optional(),
  currency: z.enum(["USD", "GBP", "EUR", "CAD"]).default("USD"),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  // Targeting
  geo: z.array(z.string().length(2)).default([]),
  os: z.array(z.enum(["ios", "android", "windows", "macos", "linux"])).default([]),
  device: z.array(z.enum(["mobile", "tablet", "desktop"])).default([]),
  language: z.array(z.string().length(2)).default([]),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

export const createCreativeSchema = z.object({
  campaignId: z.string().uuid(),
  format: z.enum(["image", "video", "html5"]),
  creativeUrl: z.string().url(),
  clickUrl: z.string().url(),
  headline: z.string().max(120).optional(),
  body: z.string().max(300).optional(),
  cta: z.string().max(40).optional(),
});

export type CreateCreativeInput = z.infer<typeof createCreativeSchema>;

export const fundWalletSchema = z.object({
  amount: z.number().int().positive().max(1_000_000_00), // up to $1M (minor units)
  currency: z.enum(["USD", "GBP", "EUR", "CAD"]),
});

export type FundWalletInput = z.infer<typeof fundWalletSchema>;
