// A tiny supertest-style client for the API: request(app).get(url), request.agent(app) keeps cookies.
function build(app, jar, method, url) {
  const headers = new Headers();
  let body;
  const req = {
    set(name, value) { headers.set(name, value); return req; },
    send(data) { headers.set('content-type', 'application/json'); body = JSON.stringify(data); return req; },
    attach(field, buffer, filename) {
      body = body instanceof FormData ? body : new FormData();
      body.append(field, new Blob([buffer]), filename);
      return req;
    },
    async run() {
      if (jar && jar.size) headers.set('cookie', [...jar].map(([k, v]) => `${k}=${v}`).join('; '));
      const response = await app.fetch(new Request(`http://localhost/api${url.replace(/^\/api/, '')}`, { method, headers, body }));
      for (const c of response.headers.getSetCookie()) {
        const [pair, ...attrs] = c.split(';');
        const [k, v] = pair.split('=');
        if (!jar) continue;
        if (attrs.some((a) => a.trim().toLowerCase() === 'max-age=0')) jar.delete(k.trim()); else jar.set(k.trim(), v);
      }
      const text = await response.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch { parsed = {}; }
      return { status: response.status, body: parsed, text, headers: Object.fromEntries(response.headers) };
    },
    then(resolve, reject) { return req.run().then(resolve, reject); },
  };
  return req;
}

const methods = (app, jar) => ({
  get: (url) => build(app, jar, 'GET', url),
  post: (url) => build(app, jar, 'POST', url),
  delete: (url) => build(app, jar, 'DELETE', url),
});

function request(app) { return methods(app, null); }
request.agent = (app) => methods(app, new Map());

module.exports = request;
