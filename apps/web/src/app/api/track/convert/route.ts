import { NextResponse } from "next/server";
import { z } from "zod";

/**
 * Conversion tracking endpoint.
 *
 * Two modes:
 *  - Pixel (GET, image): /api/track/convert?click_id=...&event=install
 *    Returns a 1x1 transparent GIF so it can be embedded as <img>.
 *  - Server-to-server (POST): JSON { click_id, event, value? }
 *
 * For Week 2 this records the conversion to the analytics pipeline (stubbed
 * via console + a future ClickHouse/Postgres events table). Real spend
 * attribution lands in Week 3 with the ad serving API.
 */

const convertSchema = z.object({
  click_id: z.string().min(1).max(128),
  event: z.string().min(1).max(64),
  value: z.number().nonnegative().optional(),
});

const PIXEL = Buffer.from(
  "R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
  "base64"
);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = convertSchema.safeParse({
    click_id: url.searchParams.get("click_id"),
    event: url.searchParams.get("event"),
    value: url.searchParams.get("value") ? Number(url.searchParams.get("value")) : undefined,
  });
  if (!parsed.success) {
    return new NextResponse("Bad request", { status: 400 });
  }
  await recordConversion(parsed.data);
  return new NextResponse(PIXEL, {
    headers: { "Content-Type": "image/gif", "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = convertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  await recordConversion(parsed.data);
  return NextResponse.json({ received: true });
}

async function recordConversion(data: z.infer<typeof convertSchema>) {
  // TODO(Week 3): write to the events table / ClickHouse with the click_id
  // joined to the campaign for spend attribution.
  if (process.env.NODE_ENV !== "production") {
    console.log("[conversion]", data);
  }
}
