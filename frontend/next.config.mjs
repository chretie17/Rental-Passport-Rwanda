import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
// On Netlify the Express API runs on the same site as a Netlify Function
// (backend/netlify/functions/api.mjs, see netlify.toml), so no proxy is needed there
// unless BACKEND_URL points at a separately hosted API. Locally it defaults to :4000.
const onNetlify = process.env.NETLIFY === 'true' && !process.env.NETLIFY_DEV;
const onVercel = !!process.env.VERCEL;
let backend = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/, '');
if (backend && !/^https?:\/\//.test(backend)) backend = `https://${backend}`;
if (!backend && onVercel) {
  throw new Error(
    'BACKEND_URL is not set. In this Vercel project, open Settings > Environment Variables, ' +
    'set BACKEND_URL to your backend project address (for example https://rental-passport-api.vercel.app), then redeploy.',
  );
}
if (!backend && !onNetlify) backend = 'http://localhost:4000';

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
