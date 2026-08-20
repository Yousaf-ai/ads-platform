/**
 * HMAC signing for SDK → server requests. The publisher's SDK holds a secret
 * key; each ad request is signed with a short-lived HMAC of the request body.
 * The server verifies the signature before counting impressions/clicks, so a
 * publisher cannot fabricate traffic without the secret.
 *
 * Scheme: `t=<unix-ms>:v1=<hex-hmac-sha256(secret, t:body)>`
 *
 * Uses the Web Crypto API so it runs in both the Edge and Node runtimes.
 */

export async function signRequest(secret: string, timestamp: number, body: string): Promise<string> {
  const mac = await hmacHex(secret, `${timestamp}:${body}`);
  return `t=${timestamp}:v1=${mac}`;
}

export async function verifyRequest(
  secret: string,
  signature: string | null,
  body: string,
  maxAgeMs = 60_000
): Promise<boolean> {
  if (!signature) return false;
  const match = /^t=(\d+):v1=([0-9a-f]+)$/.exec(signature);
  if (!match || match[1] === undefined || match[2] === undefined) return false;
  const ts = Number(match[1]);
  const sig = match[2];
  if (Number.isNaN(ts)) return false;
  if (Math.abs(Date.now() - ts) > maxAgeMs) return false; // replay window

  const expected = await hmacHex(secret, `${ts}:${body}`);
  return constantTimeEqual(expected, sig);
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
