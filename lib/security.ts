import crypto from "node:crypto";

// =============================================================================
// IP EXTRACTION & HASHING
// =============================================================================

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function hashIp(ip: string): string {
  const salt = process.env.ADMIN_SESSION_SECRET || "tatva-default-salt";
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

// =============================================================================
// SLIDING WINDOW RATE LIMITER
// =============================================================================

interface RateBucket {
  timestamps: number[];
}

const globalRateStore = globalThis as unknown as {
  __tatvaRateBuckets?: Map<string, RateBucket>;
};

const buckets: Map<string, RateBucket> =
  globalRateStore.__tatvaRateBuckets ?? new Map<string, RateBucket>();

if (!globalRateStore.__tatvaRateBuckets) {
  globalRateStore.__tatvaRateBuckets = buckets;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  // Opportunistic cleanup so the map cannot grow unboundedly
  if (buckets.size > 5000) {
    for (const [k, b] of buckets.entries()) {
      if (b.timestamps.every((ts) => ts <= cutoff)) {
        buckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

// =============================================================================
// SPAM PROTECTION (Turnstile + Honeypot + Min Submit Elapsed Trap)
// =============================================================================

export interface SpamCheckInput {
  honeypot?: unknown;
  formLoadedAt?: unknown;
  turnstileToken?: unknown;
  remoteIp?: string;
}

export async function verifySpamProtection(input: SpamCheckInput): Promise<{
  ok: boolean;
  reason?: string;
}> {
  // 1. Honeypot trap — must be empty
  if (typeof input.honeypot === "string" && input.honeypot.trim().length > 0) {
    return { ok: false, reason: "spam_honeypot_triggered" };
  }

  // 2. Time trap — Reject ultra-fast automated posts (< 1200ms)
  if (typeof input.formLoadedAt === "number" && Number.isFinite(input.formLoadedAt)) {
    const elapsed = Date.now() - input.formLoadedAt;
    if (elapsed >= 0 && elapsed < 1200) {
      return { ok: false, reason: "spam_submitted_too_fast" };
    }
  }

  // 3. Cloudflare Turnstile verification (enforced whenever secret key is configured)
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (secretKey) {
    if (typeof input.turnstileToken !== "string" || !input.turnstileToken.trim()) {
      return { ok: false, reason: "turnstile_token_missing" };
    }

    try {
      const formBody = new URLSearchParams();
      formBody.set("secret", secretKey);
      formBody.set("response", input.turnstileToken.trim());
      if (input.remoteIp) {
        formBody.set("remoteip", input.remoteIp);
      }

      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody.toString(),
      });
      const data = (await res.json()) as { success?: boolean };
      if (!res.ok || !data.success) {
        return { ok: false, reason: "turnstile_verification_failed" };
      }
    } catch {
      return { ok: false, reason: "turnstile_unreachable" };
    }
  }

  return { ok: true };
}
