import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Mock rateLimit — middleware tests do not care about its internals
vi.mock('@/lib/rateLimit', () => ({
  rateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 99 }),
}));

import { rateLimit } from '@/lib/rateLimit';
import { middleware } from '../middleware';

const mockRateLimit = vi.mocked(rateLimit);

// Helper to build NextRequest
function makeRequest(
  path: string,
  options: {
    method?: string;
    origin?: string;
    forwardedFor?: string;
    realIp?: string;
  } = {}
): NextRequest {
  const url = `http://localhost:3000${path}`;
  const headers: Record<string, string> = {};
  if (options.origin)       headers['origin'] = options.origin;
  if (options.forwardedFor) headers['x-forwarded-for'] = options.forwardedFor;
  if (options.realIp)       headers['x-real-ip'] = options.realIp;

  return new NextRequest(url, {
    method: options.method ?? 'GET',
    headers,
  });
}

describe('middleware — CORS', () => {
  beforeEach(() => {
    mockRateLimit.mockReset();
    mockRateLimit.mockResolvedValue({ success: true, remaining: 99 });
  });

  // ─── Equivalence partitions: allowed origin ────────────────────────

  describe('GET from allowed origin', () => {
    it('adds CORS headers for requests from localhost:3000', async () => {
      const req = makeRequest('/api/v1/bookings', { origin: 'http://localhost:3000' });
      const res = await middleware(req);

      expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:3000');
      expect(res.headers.get('Access-Control-Allow-Methods')).toBe('GET, OPTIONS');
      expect(res.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, Authorization');
    });
  });

  describe('GET from disallowed origin', () => {
    it('does not add CORS headers for disallowed origin', async () => {
      const req = makeRequest('/api/v1/bookings', { origin: 'https://evil.com' });
      const res = await middleware(req);

      expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    });

    it('does not add CORS headers when origin header is absent', async () => {
      const req = makeRequest('/api/v1/bookings'); // no origin header
      const res = await middleware(req);

      expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    });
  });

  // ─── OPTIONS preflight ──────────────────────────────────────────────

  describe('OPTIONS preflight requests', () => {
    it('allowed origin OPTIONS returns 204 + CORS headers', async () => {
      const req = makeRequest('/api/v1/bookings', {
        method: 'OPTIONS',
        origin: 'http://localhost:3000',
      });
      const res = await middleware(req);

      expect(res.status).toBe(204);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:3000');
      expect(res.headers.get('Access-Control-Max-Age')).toBe('86400');
    });

    it('disallowed origin OPTIONS returns 204 without CORS headers', async () => {
      const req = makeRequest('/api/v1/bookings', {
        method: 'OPTIONS',
        origin: 'https://evil.com',
      });
      const res = await middleware(req);

      expect(res.status).toBe(204);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    });

    it('OPTIONS requests skip rate limiting', async () => {
      const req = makeRequest('/api/v1/bookings', {
        method: 'OPTIONS',
        origin: 'http://localhost:3000',
      });
      await middleware(req);

      expect(mockRateLimit).not.toHaveBeenCalled();
    });
  });
});

describe('middleware — Rate Limit', () => {
  beforeEach(() => {
    mockRateLimit.mockReset();
    mockRateLimit.mockResolvedValue({ success: true, remaining: 99 });
  });

  // ─── Equivalence partitions: apply / skip by path ──────────────────

  describe('rate limiting applies only to /api/... paths', () => {
    it('/api/v1/bookings → applies rate limit', async () => {
      const req = makeRequest('/api/v1/bookings');
      await middleware(req);

      expect(mockRateLimit).toHaveBeenCalledOnce();
    });

    it('/ → skips rate limit', async () => {
      const req = makeRequest('/');
      await middleware(req);

      expect(mockRateLimit).not.toHaveBeenCalled();
    });

    it('/about → skips rate limit', async () => {
      const req = makeRequest('/about');
      await middleware(req);

      expect(mockRateLimit).not.toHaveBeenCalled();
    });
  });

  // ─── Equivalence partitions: rate limit success / failure ──────────

  describe('rate limit: success', () => {
    it('adds X-RateLimit-Remaining header when success=true', async () => {
      mockRateLimit.mockResolvedValue({ success: true, remaining: 42 });
      const req = makeRequest('/api/v1/bookings');
      const res = await middleware(req);

      expect(res.headers.get('X-RateLimit-Remaining')).toBe('42');
      expect(res.status).not.toBe(429);
    });
  });

  describe('rate limit: exceeded', () => {
    it('returns 429 when success=false', async () => {
      mockRateLimit.mockResolvedValue({ success: false, remaining: 0 });
      const req = makeRequest('/api/v1/bookings');
      const res = await middleware(req);

      expect(res.status).toBe(429);
    });

    it('429 response includes Retry-After: 60 header', async () => {
      mockRateLimit.mockResolvedValue({ success: false, remaining: 0 });
      const req = makeRequest('/api/v1/bookings');
      const res = await middleware(req);

      expect(res.headers.get('Retry-After')).toBe('60');
    });

    it('429 response includes X-RateLimit-Remaining: 0', async () => {
      mockRateLimit.mockResolvedValue({ success: false, remaining: 0 });
      const req = makeRequest('/api/v1/bookings');
      const res = await middleware(req);

      expect(res.headers.get('X-RateLimit-Remaining')).toBe('0');
    });

    it('429 response body contains error: Too Many Requests', async () => {
      mockRateLimit.mockResolvedValue({ success: false, remaining: 0 });
      const req = makeRequest('/api/v1/bookings');
      const res = await middleware(req);
      const body = await res.json();

      expect(body.error).toBe('Too Many Requests');
    });
  });

  // ─── IP address resolution priority ────────────────────────────────

  describe('IP address resolution', () => {
    it('uses first IP from x-forwarded-for when present', async () => {
      const req = makeRequest('/api/v1/bookings', {
        forwardedFor: '1.2.3.4, 5.6.7.8, 9.10.11.12',
      });
      await middleware(req);

      expect(mockRateLimit).toHaveBeenCalledWith('1.2.3.4');
    });

    it('uses x-real-ip when x-forwarded-for is absent', async () => {
      const req = makeRequest('/api/v1/bookings', {
        realIp: '192.168.1.1',
      });
      await middleware(req);

      expect(mockRateLimit).toHaveBeenCalledWith('192.168.1.1');
    });

    it('falls back to "anonymous" when both headers are absent', async () => {
      const req = makeRequest('/api/v1/bookings');
      await middleware(req);

      expect(mockRateLimit).toHaveBeenCalledWith('anonymous');
    });

    it('trims whitespace from x-forwarded-for IP', async () => {
      const req = makeRequest('/api/v1/bookings', {
        forwardedFor: '  1.2.3.4  , 5.6.7.8',
      });
      await middleware(req);

      expect(mockRateLimit).toHaveBeenCalledWith('1.2.3.4');
    });
  });
});
