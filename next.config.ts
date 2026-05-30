import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === 'development';

// Production CSP (strict)
// Development CSP (allows HMR websocket)
const cspHeader = isDev
  ? [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // required for Next.js HMR
      "style-src 'self' 'unsafe-inline'",                 // inline styles for Recharts
      "connect-src 'self' ws://localhost:3000",            // HMR websocket
      "img-src 'self' data:",
      "font-src 'self'",
    ].join('; ')
  : [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",  // required for Next.js inline scripts
      "style-src 'self' 'unsafe-inline'",   // inline styles for Recharts
      "connect-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "frame-ancestors 'none'",             // modern alternative to X-Frame-Options
    ].join('; ');

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Prevent clickjacking
          { key: 'X-Frame-Options', value: 'DENY' },
          // Prevent MIME sniffing
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Minimise referrer leakage
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Disable unnecessary browser features
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // Enforce HTTPS (production only)
          ...(!isDev
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
            : []),
          // Mitigate XSS and injection attacks
          { key: 'Content-Security-Policy', value: cspHeader },
        ],
      },
    ];
  },
};

export default nextConfig;
