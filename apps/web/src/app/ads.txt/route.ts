import { NextResponse } from "next/server";

/**
 * ads.txt — Authorized Digital Sellers. Declares which sellers are allowed
 * to monetize this platform's inventory, so buyers can detect domain
 * spoofing. Format (IAB):
 *   <domain>, <publisherAccountId>, <accountType>, <certificateId?>
 *
 * In production this is generated from the approved publisher apps table.
 * For the MVP we declare ourselves as the only direct seller.
 */
export async function GET() {
  const domain = process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL).hostname
    : "yourplatform.com";
  const lines = [
    `${domain}, direct, RESELLER`,
    `google.com, pub-0000000000000000, DIRECT`, // example: AdMob mediation
  ];
  return new NextResponse(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
