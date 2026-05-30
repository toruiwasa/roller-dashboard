import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { rateLimit } from '@/lib/rateLimit';

// ─── CORS configuration ─────────────────────────────────────────────
// Production: allow only the Vercel deployment URL
// Development: allow localhost

const ALLOWED_ORIGINS =
  process.env.NODE_ENV === 'production'
    ? [process.env.NEXT_PUBLIC_APP_URL ?? ''].filter(Boolean)
    : ['http://localhost:3000'];

function setCorsHeaders(res: NextResponse, origin: string): void {
  res.headers.set('Access-Control-Allow-Origin', origin);
  res.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.headers.set('Access-Control-Max-Age', '86400'); // cache preflight for 24 hours
}

// ─── Middleware ───────────────────────────────────────────────────

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const origin = req.headers.get('origin') ?? '';

  // Handle OPTIONS preflight requests
  if (req.method === 'OPTIONS') {
    const res = new NextResponse(null, { status: 204 });
    if (ALLOWED_ORIGINS.includes(origin)) {
      setCorsHeaders(res, origin);
    }
    return res;
  }

  const res = NextResponse.next();

  // Set CORS headers (allowed origins only)
  if (ALLOWED_ORIGINS.includes(origin)) {
    setCorsHeaders(res, origin);
  }

  // Apply rate limiting to API routes only
  if (pathname.startsWith('/api/')) {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      'anonymous';

    const { success, remaining } = await rateLimit(ip);

    // Expose remaining request count in response header
    res.headers.set('X-RateLimit-Remaining', remaining.toString());

    if (!success) {
      return new NextResponse(
        JSON.stringify({ error: 'Too Many Requests' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }
  }

  return res;
}

// ─── Matcher: exclude static files and Next.js internals ───────────

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
