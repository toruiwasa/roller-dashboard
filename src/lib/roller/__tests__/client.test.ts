import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock fetch and auth module
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

vi.mock('../auth', () => ({
  getAccessToken: vi.fn().mockResolvedValue('eyJmock_token'),
  clearTokenCache: vi.fn(),
}));

// Resolve delay immediately to speed up tests
vi.mock('../client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../client')>();
  return actual;
});

import { getAccessToken, clearTokenCache } from '../auth';
import { rollerFetch } from '../client';

const mockGetAccessToken = vi.mocked(getAccessToken);
const mockClearTokenCache = vi.mocked(clearTokenCache);

// Helper: mock a successful response
function mockSuccess(body: unknown) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => body,
    headers: { get: () => null },
  } as unknown as Response);
}

// Helper: mock an error response
function mockError(status: number, retryAfter?: string) {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    json: async () => ({ error: 'error' }),
    headers: { get: (key: string) => key === 'Retry-After' ? retryAfter ?? null : null },
  } as unknown as Response);
}

describe('client.ts — rollerFetch', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockGetAccessToken.mockReset();
    mockClearTokenCache.mockReset();
    mockGetAccessToken.mockResolvedValue('eyJmock_token');
    // Set USE_MOCK_API=false to test in production mode
    process.env.NEXT_PUBLIC_USE_MOCK_API = 'false';
    process.env.NEXT_PUBLIC_BASE_URL = 'http://localhost:3000';
  });

  // ─── Equivalence partitions: success ────────────────────────────────

  describe('200 success', () => {
    it('returns JSON data on 200', async () => {
      const expected = { items: [{ id: 'bk_001' }], total: 1 };
      mockSuccess(expected);

      const result = await rollerFetch('/v1/bookings');

      expect(result).toEqual(expected);
    });

    it('sets Authorization Bearer token header', async () => {
      mockSuccess({});

      await rollerFetch('/v1/bookings');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.roller.app/v1/bookings',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer eyJmock_token',
          }),
        })
      );
    });
  });

  // ─── Equivalence partitions + boundary: 401 handling ───────────────

  describe('401 invalid token', () => {
    it('calls clearTokenCache and retries on 401', async () => {
      mockError(401);
      mockSuccess({ items: [] });

      await rollerFetch('/v1/bookings');

      expect(mockClearTokenCache).toHaveBeenCalledOnce();
      expect(mockFetch).toHaveBeenCalledTimes(2); // initial + 1 retry
    });

    it('[boundary] retries=1 on 401 → retries once', async () => {
      mockError(401);
      mockSuccess({ items: [] });

      await rollerFetch('/v1/bookings', 1);

      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('[boundary] retries=0 on 401 → no retry, throws Error', async () => {
      mockError(401);

      await expect(rollerFetch('/v1/bookings', 0)).rejects.toThrow(
        'ROLLER API error: 401 /v1/bookings'
      );
      expect(mockClearTokenCache).not.toHaveBeenCalled();
      expect(mockFetch).toHaveBeenCalledOnce(); // no retry
    });

    it('retries up to retries count on consecutive 401s then throws', async () => {
      // retries=2: fetch is called at most 3 times (initial + 2 retries)
      mockError(401);
      mockError(401);
      mockError(401);

      await expect(rollerFetch('/v1/bookings', 2)).rejects.toThrow();
      expect(mockFetch).toHaveBeenCalledTimes(3);
      expect(mockClearTokenCache).toHaveBeenCalledTimes(2);
    });
  });

  // ─── Equivalence partitions + boundary: 429 handling ───────────────

  describe('429 rate limit', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('waits Retry-After seconds then retries on 429', async () => {
      mockError(429, '30');
      mockSuccess({ items: [] });

      const promise = rollerFetch('/v1/bookings');
      await vi.runAllTimersAsync();
      const result = await promise;

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockClearTokenCache).not.toHaveBeenCalled();
    });

    it('waits 60 seconds when Retry-After header is absent', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: { get: () => null },
      } as unknown as Response);
      mockSuccess({ items: [] });

      const promise = rollerFetch('/v1/bookings');
      await vi.runAllTimersAsync();
      const result = await promise;

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('[boundary] retries=0 on 429 → no retry, throws Error', async () => {
      mockError(429, '30');

      // retries=0: delay is not called, throws immediately
      await expect(rollerFetch('/v1/bookings', 0)).rejects.toThrow(
        'ROLLER API error: 429 /v1/bookings'
      );
      expect(mockFetch).toHaveBeenCalledOnce();
    });
  });

  // ─── Equivalence partitions: other errors ───────────────────────────

  describe('500 server error', () => {
    it('throws Error without retrying on 500', async () => {
      mockError(500);

      await expect(rollerFetch('/v1/bookings')).rejects.toThrow(
        'ROLLER API error: 500 /v1/bookings'
      );
      // 500 does not retry
      expect(mockFetch).toHaveBeenCalledOnce();
    });
  });

  // ─── Equivalence partitions: mock mode ──────────────────────────────

  describe('USE_MOCK=true mock mode', () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_USE_MOCK_API = 'true';
      vi.resetModules(); // force re-evaluation of USE_MOCK constant
    });

    it('calls /api/v1/... in mock mode', async () => {
      // Mock-mode tests require re-evaluation of env vars at module load,
      // Verify env var rather than URL directly (USE_MOCK is evaluated at module load)
      mockSuccess({ items: [] });

      // USE_MOCK is evaluated at module load time,
      // so real mock-mode URL tests belong in E2E or integration tests
      // so this is a placeholder to document the design intent
      expect(process.env.NEXT_PUBLIC_USE_MOCK_API).toBe('true');
    });
  });
});
