import { describe, it, expect, beforeEach, vi } from 'vitest';

// Test in-memory fallback in an environment without Upstash
// Unset env vars to force in-memory mode
beforeEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  vi.resetModules(); // reset memoryStore
});

async function loadRateLimit() {
  const mod = await import('../rateLimit');
  return mod.rateLimit;
}

const MAX = 100; // must match MAX_REQUESTS

describe('rateLimit — in-memory fallback', () => {

  // ─── Equivalence partitions: first / normal ─────────────────────────

  describe('first request', () => {
    it('first request returns success=true, remaining=99', async () => {
      const rateLimit = await loadRateLimit();
      const result = await rateLimit('1.2.3.4');

      expect(result.success).toBe(true);
      expect(result.remaining).toBe(MAX - 1);
    });
  });

  describe('different IPs are managed independently', () => {
    it('consuming 99 requests for IP-A does not affect IP-B', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < MAX - 1; i++) {
        await rateLimit('10.0.0.1');
      }

      const result = await rateLimit('10.0.0.2');
      expect(result.success).toBe(true);
      expect(result.remaining).toBe(MAX - 1);
    });
  });

  // ─── Boundary analysis: around the limit ───────────────────────────

  describe('limit boundary values', () => {
    it('[boundary] 99th request → success=true, remaining=1', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < 98; i++) await rateLimit('2.2.2.2');
      const result = await rateLimit('2.2.2.2');

      expect(result.success).toBe(true);
      expect(result.remaining).toBe(1);
    });

    it('[boundary] 100th request → success=true, remaining=0 (exactly allowed)', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < 99; i++) await rateLimit('3.3.3.3');
      const result = await rateLimit('3.3.3.3');

      expect(result.success).toBe(true);
      expect(result.remaining).toBe(0);
    });

    it('[boundary] 101st request → success=false, remaining=0 (exceeded)', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < MAX; i++) await rateLimit('4.4.4.4');
      const result = await rateLimit('4.4.4.4');

      expect(result.success).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('remaining stays 0 after limit exceeded (never negative)', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < MAX + 10; i++) await rateLimit('5.5.5.5');
      const result = await rateLimit('5.5.5.5');

      expect(result.remaining).toBeGreaterThanOrEqual(0);
    });
  });

  // ─── Time window reset ──────────────────────────────────────────

  describe('window reset', () => {
    it('count resets after 1-minute window expires', async () => {
      const rateLimit = await loadRateLimit();

      // Consume up to the limit
      for (let i = 0; i < MAX; i++) await rateLimit('6.6.6.6');
      const before = await rateLimit('6.6.6.6');
      expect(before.success).toBe(false);

      // Advance Date.now by 1 minute
      const originalNow = Date.now;
      Date.now = () => originalNow() + 60_000; // now === resetAt → triggers reset

      try {
        const after = await rateLimit('6.6.6.6');
        expect(after.success).toBe(true);
        expect(after.remaining).toBe(MAX - 1);
      } finally {
        Date.now = originalNow;
      }
    });

    it('[boundary] 1ms before window end → not reset', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < MAX; i++) await rateLimit('7.7.7.7');

      const originalNow = Date.now;
      Date.now = () => originalNow() + 59_999; // 1ms before resetAt

      try {
        const result = await rateLimit('7.7.7.7');
        expect(result.success).toBe(false); // not yet reset
      } finally {
        Date.now = originalNow;
      }
    });

    it('[boundary] exactly at window end (now === resetAt) → reset', async () => {
      const rateLimit = await loadRateLimit();

      for (let i = 0; i < MAX; i++) await rateLimit('8.8.8.8');

      const originalNow = Date.now;
      Date.now = () => originalNow() + 60_000; // now === resetAt

      try {
        const result = await rateLimit('8.8.8.8');
        expect(result.success).toBe(true); // resets because >= condition
        expect(result.remaining).toBe(MAX - 1);
      } finally {
        Date.now = originalNow;
      }
    });
  });

  // ─── Upstash switching ──────────────────────────────────────────────

  describe('switching based on Upstash env vars', () => {
    it('falls back to in-memory when env vars are absent (no error)', async () => {
      const rateLimit = await loadRateLimit();
      await expect(rateLimit('9.9.9.9')).resolves.toBeDefined();
    });
  });
});
