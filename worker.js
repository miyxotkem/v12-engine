// Cloudflare serves static files whole, but Safari only plays audio from servers that answer Range requests.
export default {
  async fetch(req, env) {
    const res = await env.ASSETS.fetch(req);
    if (req.method !== 'GET' || res.status !== 200) return res;
    const headers = new Headers(res.headers), m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''), same = req.headers.get('if-range');
    headers.set('accept-ranges', 'bytes');
    if (!m || !(m[1] || m[2]) || (same && same !== res.headers.get('etag'))) return new Response(res.body, { headers });
    const file = await res.arrayBuffer(), n = file.byteLength;
    const from = m[1] ? +m[1] : Math.max(0, n - m[2]), to = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
    headers.delete('content-length');
    if (from > to) { headers.set('content-range', `bytes */${n}`); return new Response(null, { status: 416, headers }) }
    headers.set('content-range', `bytes ${from}-${to}/${n}`);
    return new Response(file.slice(from, to + 1), { status: 206, headers });
  },
};
