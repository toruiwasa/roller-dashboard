/**
 * Rate Limiter
 *
 * Production: Upstash Redis (requires UPSTASH_REDIS_REST_URL / TOKEN env vars)
 * Local: in-memory fallback (works without Upstash)
 */

type RateLimitResult = { success: boolean; remaining: number };

// ─── In-memory fallback ─────────────────────────────────────────────
// Not shared across serverless instances —
// intended for local development and testing only

const memoryStore = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;   // 1 minute
const MAX_REQUESTS = 100;   // 100 requests per minute

function memoryRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const record = memoryStore.get(key);

  if (!record || now >= record.resetAt) {
    memoryStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { success: true, remaining: MAX_REQUESTS - 1 };
  }

  record.count += 1;
  const success = record.count <= MAX_REQUESTS;
  return { success, remaining: Math.max(0, MAX_REQUESTS - record.count) };
}

// ─── Upstash Redis (production) ────────────────────────────────────

async function upstashRateLimit(key: string): Promise<RateLimitResult> {
  const { Ratelimit } = await import('@upstash/ratelimit');
  const { Redis } = await import('@upstash/redis');

  const ratelimit = new Ratelimit({
    redis: new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    }),
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS, '1 m'),
    analytics: false,
  });

  const result = await ratelimit.limit(key);
  return { success: result.success, remaining: result.remaining };
}

// ─── Export: auto-switch based on environment ───────────────────────

export async function rateLimit(ip: string): Promise<RateLimitResult> {
  const hasUpstash =
    !!process.env.UPSTASH_REDIS_REST_URL &&
    !!process.env.UPSTASH_REDIS_REST_TOKEN;

  if (hasUpstash) {
    return upstashRateLimit(`roller-dashboard:${ip}`);
  }

  // Fallback (for local development)
  return memoryRateLimit(`roller-dashboard:${ip}`);
}
