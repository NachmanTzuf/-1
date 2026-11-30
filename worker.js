const POS_URL = 'https://cashontab4.co.il/api/order?token=f053383c-8f09-11f1-bf7a-005056011789&type=4&code=e33b&lang=2';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' };
export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return new Response(JSON.stringify({ ok: false, error: 'Method Not Allowed' }), { status: 405, headers: CORS });
    try {
      const payload = await request.json();
      const headers = { 'Content-Type': 'application/json', ...(env.POS_API_KEY ? { 'Authorization': `Bearer ${env.POS_API_KEY}` } : {}) };
      const upstream = await fetch(env.CUSTOM_POS_URL || POS_URL, { method: 'POST', headers, body: JSON.stringify(payload) });
      const text = await upstream.text();
      return new Response(JSON.stringify({ ok: upstream.ok, status: upstream.status, upstreamBody: text }), { status: upstream.ok ? 200 : 502, headers: { ...CORS, 'Content-Type': 'application/json' } });
    } catch (err) { return new Response(JSON.stringify({ ok: false, error: String(err) }), { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } }); }
  }
};
