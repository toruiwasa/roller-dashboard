import { getAccessToken, clearTokenCache } from './auth';

const ROLLER_API_BASE = 'https://api.roller.app';
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === 'true';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function rollerFetch<T>(
  path: string,
  retries = 2
): Promise<T> {
  // Mock mode: forward to own API Routes (/api/v1/...)
  if (USE_MOCK) {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api${path}`);
    if (!res.ok) throw new Error(`Mock error: ${res.status}`);
    return res.json() as Promise<T>;
  }

  // Production mode: forward to ROLLER API
  const token = await getAccessToken();

  const res = await fetch(`${ROLLER_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  // 401: token invalid → clear cache and retry
  if (res.status === 401 && retries > 0) {
    clearTokenCache();
    return rollerFetch<T>(path, retries - 1);
  }

  // 429: rate limit hit → wait Retry-After seconds and retry
  if (res.status === 429 && retries > 0) {
    const wait = Number(res.headers.get('Retry-After') ?? 60);
    await delay(wait * 1000);
    return rollerFetch<T>(path, retries - 1);
  }

  if (!res.ok) {
    throw new Error(`ROLLER API error: ${res.status} ${path}`);
  }

  return res.json() as Promise<T>;
}
