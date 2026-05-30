import type { RollerTokenResponse } from '@/types/roller';

const ROLLER_AUTH_URL = 'https://auth.roller.app/oauth/token';

let cachedToken: string | null = null;
let tokenExpiresAt: number = 0;

export async function getAccessToken(): Promise<string> {
  const now = Date.now();

  // Reuse token if more than 30 seconds before expiry
  if (cachedToken && now < tokenExpiresAt - 30_000) {
    return cachedToken;
  }

  const clientId = process.env.ROLLER_CLIENT_ID;
  const clientSecret = process.env.ROLLER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('ROLLER_CLIENT_ID / ROLLER_CLIENT_SECRET are not set');
  }

  const res = await fetch(ROLLER_AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!res.ok) {
    throw new Error(`Token fetch failed: ${res.status}`);
  }

  const data: RollerTokenResponse = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = now + data.expires_in * 1000;

  return cachedToken;
}

export function clearTokenCache(): void {
  cachedToken = null;
  tokenExpiresAt = 0;
}
