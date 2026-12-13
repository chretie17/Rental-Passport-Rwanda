// Netlify Function: runs the whole Express API (backend/) on this same site, at /api/*.
// The Express app listens on a private loopback port inside the function, and each
// request is forwarded to it unchanged, so cookies, uploads and errors behave exactly
// as they do locally. Needs DATABASE_URL, SESSION_SECRET and DATA_KEY on the site.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const configModule = require('../../src/config.js');
const dbModule = require('../../src/db.js');
const appModule = require('../../src/app.js');

export const config = { path: '/api/*' };

let ready = null;

function start() {
  ready ??= (async () => {
    const cfg = configModule.loadConfig();
    const db = dbModule.createDb(cfg.databaseUrl);
    const app = appModule.createApp({ db, config: cfg });
    const server = await new Promise((resolve, reject) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
      s.on('error', reject);
    });
    return `http://127.0.0.1:${server.address().port}`;
  })();
  return ready;
}

// Hop-by-hop headers, and ones fetch recomputes, are not forwarded.
const DROP_REQUEST = ['host', 'connection', 'content-length', 'accept-encoding', 'x-forwarded-for', 'x-forwarded-proto', 'x-forwarded-host'];
const DROP_RESPONSE = ['connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length'];

export default async (request, context) => {
  let base;
  try {
    base = await start();
  } catch (e) {
    ready = null;
    console.error('Rental Passport API could not start:', e);
    return Response.json(
      { error: `The Rental Passport API is not configured yet: ${e.message}`, code: 'BACKEND_NOT_CONFIGURED' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  for (const h of DROP_REQUEST) headers.delete(h);
  // Express trusts the proxy for req.ip and secure cookies; give it the real client and scheme.
  headers.set('x-forwarded-for', context.ip || '');
  headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
  headers.set('x-forwarded-host', url.host);

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const res = await fetch(base + url.pathname + url.search, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: 'manual',
  });

  const out = new Headers(res.headers);
  for (const h of DROP_RESPONSE) out.delete(h);
  return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers: out });
};
