import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
// On Netlify (outside `netlify dev`) there is no backend on localhost, so without
// BACKEND_URL the proxy is skipped and app/api/[...path]/route.js answers instead
// with a clear "backend not connected" error. Locally it still defaults to :4000.
const onNetlify = process.env.NETLIFY === 'true' && !process.env.NETLIFY_DEV;
const backend = process.env.BACKEND_URL || (onNetlify ? null : 'http://localhost:4000');

const nextConfig = {
  // This app has its own lockfile inside a monorepo; keep Turbopack rooted here.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  // The browser only talks to Next.js; /api/* is proxied to the Express backend,
  // so the session cookie stays first-party and no CORS is needed.
  async rewrites() {
    if (!backend) return [];
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
  },
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    }];
  },
};

export default nextConfig;
