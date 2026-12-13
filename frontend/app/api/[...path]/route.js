// PLACEHOLDER: only reached when BACKEND_URL is not set on Netlify.
// When BACKEND_URL is set, next.config.mjs proxies /api/* to the Express backend
// and this handler never runs.
const notConnected = () =>
  Response.json(
    {
      error: 'The Rental Passport API is not connected yet. Set BACKEND_URL on this site and redeploy.',
      code: 'BACKEND_NOT_CONFIGURED',
    },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );

export const GET = notConnected;
export const POST = notConnected;
export const PUT = notConnected;
export const PATCH = notConnected;
export const DELETE = notConnected;
