// The API's request handling, used by the Next.js route handlers in app/api.
// Each module in server/routes registers its endpoints on a small router
// (r.get / r.post / r.delete with optional middleware), and api.fetch(request)
// runs the matching one and returns a standard Response.
const { randomToken } = require('./lib/security');

const SESSION_COOKIE = 'rp.sid';
const SESSION_MS = 2 * 60 * 60 * 1000; // two hours, renewed on every request
const MAX_JSON = 100 * 1024;
const MAX_UPLOAD = 4 * 1024 * 1024;

function createRouter() {
  const routes = [];
  const add = (method) => (path, ...handlers) => {
    const keys = [];
    const pattern = new RegExp(`^${path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}$`);
    routes.push({ method, path, pattern, keys, handlers });
  };
  return { routes, get: add('GET'), post: add('POST'), delete: add('DELETE') };
}

function parseCookies(header) {
  const out = {};
  for (const part of (header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// Sessions are stored in the "session" table; the cookie only holds a random id.
async function loadSession(db, sid) {
  const row = sid ? await db.one('SELECT sess FROM "session" WHERE sid=$1 AND expire > now()', [sid]) : null;
  const state = { sid: row ? sid : null, destroyed: false, oldSids: [] };
  const session = { ...(row ? row.sess : {}) };
  Object.defineProperties(session, {
    regenerate: { value: (cb) => { state.oldSids.push(state.sid); state.sid = null; for (const k of Object.keys(session)) delete session[k]; if (cb) cb(); return Promise.resolve(); } },
    destroy: { value: (cb) => { state.oldSids.push(state.sid); state.sid = null; state.destroyed = true; for (const k of Object.keys(session)) delete session[k]; if (cb) cb(); return Promise.resolve(); } },
  });
  return { session, state };
}

async function saveSession(db, { session, state }) {
  for (const old of state.oldSids) if (old) await db.query('DELETE FROM "session" WHERE sid=$1', [old]);
  if (state.destroyed || Object.keys(session).length === 0) return null;
  state.sid ||= randomToken(32);
  await db.query(
    `INSERT INTO "session" (sid, sess, expire) VALUES ($1, $2, now() + interval '${SESSION_MS / 1000} seconds')
     ON CONFLICT (sid) DO UPDATE SET sess=EXCLUDED.sess, expire=EXCLUDED.expire`,
    [state.sid, JSON.stringify(session)]);
  return state.sid;
}

function cookie(name, value, { secure, maxAge }) {
  const parts = [`${name}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(maxAge / 1000)}`];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

// A response being built by a handler: res.status(201).json({...}), res.set(...), res.send(buffer).
function createRes() {
  const res = {
    statusCode: 200, headers: new Headers(), body: undefined, done: false, clearCookies: [],
    status(code) { res.statusCode = code; return res; },
    set(name, value) { res.headers.set(name, value); return res; },
    json(data) { res.headers.set('Content-Type', 'application/json; charset=utf-8'); res.body = JSON.stringify(data); res.done = true; return res; },
    send(data) { res.body = data; res.done = true; return res; },
    clearCookie(name) { res.clearCookies.push(name); return res; },
  };
  return res;
}

class BodyError extends Error {
  constructor(status, message) { super(message); this.status = status; this.expose = true; }
}

async function readBody(request, req) {
  if (['GET', 'HEAD'].includes(request.method)) return;
  const type = request.headers.get('content-type') || '';
  if (type.startsWith('multipart/form-data')) {
    if (Number(request.headers.get('content-length') || 0) > MAX_UPLOAD + 64 * 1024) throw new BodyError(413, 'Evidence files must be 4 MB or smaller.');
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') req.body[key] = value;
      else if (key === 'file') {
        if (value.size > MAX_UPLOAD) throw new BodyError(413, 'Evidence files must be 4 MB or smaller.');
        req.file = { buffer: Buffer.from(await value.arrayBuffer()), originalname: value.name, size: value.size, mimetype: value.type };
      }
    }
    return;
  }
  const text = await request.text();
  if (!text) return;
  if (text.length > MAX_JSON) throw new BodyError(413, 'Request is too large.');
  if (type.includes('json')) {
    try { req.body = JSON.parse(text); } catch { throw new BodyError(400, 'Malformed JSON.'); }
    if (!req.body || typeof req.body !== 'object') req.body = {};
  }
}

// Run Express-style handlers (req, res, next) in order until one answers.
async function runHandlers(handlers, req, res) {
  for (const handler of handlers) {
    let advanced = false;
    await new Promise((resolve, reject) => {
      const next = (err) => { advanced = true; if (err) reject(err); else resolve(); };
      Promise.resolve().then(() => handler(req, res, next)).then(() => { if (!advanced) resolve(); }, reject);
    });
    if (!advanced || res.done) return;
  }
}

function createApi({ db, config, modules, middleware = [] }) {
  const router = createRouter();
  for (const mod of modules) mod(router, { db, config });

  function match(method, path) {
    let pathMatched = false;
    for (const route of router.routes) {
      const m = route.pattern.exec(path);
      if (!m) continue;
      pathMatched = true;
      if (route.method === method || (method === 'HEAD' && route.method === 'GET')) {
        const params = {};
        route.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { route, params };
      }
    }
    return pathMatched ? 'method' : null;
  }

  async function fetchApi(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
    const res = createRes();
    const found = match(request.method, path);
    if (!found || found === 'method') {
      return Response.json({ error: 'Not found.' }, { status: found ? 405 : 404 });
    }

    const cookies = parseCookies(request.headers.get('cookie'));
    const store = await loadSession(db, cookies[SESSION_COOKIE]);
    const forwarded = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    const req = {
      method: request.method,
      path,
      url: path + url.search,
      params: found.params,
      query: Object.fromEntries(url.searchParams),
      body: {},
      file: null,
      user: null,
      session: store.session,
      get sessionID() { return store.state.sid; },
      ip: request.headers.get('x-real-ip') || forwarded || '127.0.0.1',
      get: (name) => request.headers.get(name),
    };

    try {
      await readBody(request, req);
      await runHandlers([...middleware, ...found.route.handlers], req, res);
      if (!res.done) res.status(404).json({ error: 'Not found.' });
    } catch (err) {
      if (!err.expose) console.error(err);
      res.status(err.status || 500).json({ error: err.expose ? err.message : 'Something went wrong.' });
    }

    const secure = url.protocol === 'https:';
    const sid = await saveSession(db, store);
    if (sid) res.headers.append('Set-Cookie', cookie(SESSION_COOKIE, sid, { secure, maxAge: SESSION_MS }));
    else if (cookies[SESSION_COOKIE] || res.clearCookies.length) res.headers.append('Set-Cookie', cookie(SESSION_COOKIE, '', { secure, maxAge: 0 }));
    res.headers.set('Cache-Control', res.headers.get('Cache-Control') || 'no-store');
    res.headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(request.method === 'HEAD' ? null : res.body, { status: res.statusCode, headers: res.headers });
  }

  return { fetch: fetchApi, routes: router.routes };
}

module.exports = { createApi };
