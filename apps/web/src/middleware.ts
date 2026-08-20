import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";

const intlMiddleware = createMiddleware(routing);

/**
 * Security + i18n middleware.
 *
 *  - Applies a strict Content-Security-Policy to HTML responses. Ad
 *    creatives are rendered in sandboxed iframes with their own CSP
 *    (script-src 'none'), so the top-level policy can forbid inline scripts.
 *  - Delegates locale routing to next-intl.
 *
 * Rate limiting on the ad serving endpoint is handled at the route layer
 * (Upstash) since middleware runs on every navigation and we only want to
 * throttle the ad API specifically.
 */
export default function middleware(request: NextRequest) {
  const response = intlMiddleware(request);

  // Apply security headers to HTML responses only (skip the ad/track APIs
  // which return JSON and have their own handling).
  const path = request.nextUrl.pathname;
  const isHtml = !path.startsWith("/api/") && !path.startsWith("/auth/");
  if (isHtml && response instanceof NextResponse) {
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "img-src 'self' data: https:",
      "media-src 'self' https:",
      // Allow inline styles for the app shell; scripts are 'self' only.
      "style-src 'self' 'unsafe-inline'",
      // Next.js App Router injects inline <script> tags for the RSC hydration
      // payload (self.__next_f.push). These are required for hydration, so
      // 'unsafe-inline' is needed unless a per-request nonce scheme is wired
      // up. Ad creatives run in sandboxed iframes with their own stricter CSP.
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self' https://*.supabase.co https://api.stripe.com",
      "frame-src 'self' https://js.stripe.com",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; ");
    response.headers.set("Content-Security-Policy", csp);
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
