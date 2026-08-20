import { NextResponse } from "next/server";

/**
 * sellers.json — IAB Tech Lab sellers.json spec. A JSON manifest of the
 * sellers in the supply chain so buyers can verify the path of inventory.
 * In production generated from approved publisher apps + their KYC entity.
 */
export async function GET() {
  const domain = process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL).hostname
    : "yourplatform.com";
  const doc = {
    sellers: [
      {
        seller_id: "self",
        name: "Ads Platform",
        domain,
        seller_type: "PUBLISHER",
        is_confidential: 0,
      },
    ],
  };
  return NextResponse.json(doc, {
    headers: { "cache-control": "public, max-age=3600" },
  });
}
