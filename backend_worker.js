/**
 * Makolet Tzivon Cloud Sync Backend (Cloudflare Worker + KV)
 * Endpoints:
 *   GET  /api/health          -> { ok: true, store: "e33b" }
 *   GET  /api/catalog         -> { deleted: [], edits: {}, added: [], updatedAt }
 *   PUT  /api/catalog         -> Save catalog patches (optional X-Admin-Pin)
 *   GET  /api/orders          -> List recent orders (optional X-Admin-Pin)
 *   POST /api/orders          -> Submit new customer order
 *   PATCH /api/orders/:id     -> Update status or line picked state (optional X-Admin-Pin)
 *   DELETE /api/orders/:id    -> Remove an order (optional X-Admin-Pin)
 *
 * Binding required in Cloudflare Worker settings:
 *   KV Namespace: MAKOLET_KV
 *   Optional Secret / Env Var: ADMIN_PIN (if set, mutating/reading admin endpoints require X-Admin-Pin header)
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Pin",
  "Access-Control-Max-Age": "86400"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS
    }
  });
}

function checkPin(request, env) {
  if (!env.ADMIN_PIN) return true;
  const given = request.headers.get("X-Admin-Pin") || "";
  return given === String(env.ADMIN_PIN);
}

const DEFAULT_CATALOG = { deleted: [], edits: {}, added: [], updatedAt: 0 };

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    try {
      if (path === "/" || path === "/api/health") {
        return json({ ok: true, store: "e33b", hasKv: Boolean(env.MAKOLET_KV), pinEnabled: Boolean(env.ADMIN_PIN) });
      }

      if (!env.MAKOLET_KV) {
        return json({ error: "KV namespace MAKOLET_KV not bound" }, 500);
      }

      if (path === "/api/catalog" && request.method === "GET") {
        const raw = await env.MAKOLET_KV.get("catalog_patches", "json");
        return json(raw || DEFAULT_CATALOG);
      }

      if (path === "/api/catalog" && request.method === "PUT") {
        if (!checkPin(request, env)) return json({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const payload = {
          deleted: Array.isArray(body.deleted) ? body.deleted : [],
          edits: body.edits && typeof body.edits === "object" ? body.edits : {},
          added: Array.isArray(body.added) ? body.added : [],
          updatedAt: Number(body.updatedAt) || Date.now()
        };
        await env.MAKOLET_KV.put("catalog_patches", JSON.stringify(payload));
        return json({ ok: true, updatedAt: payload.updatedAt });
      }

      if (path === "/api/orders" && request.method === "GET") {
        if (!checkPin(request, env)) return json({ error: "Unauthorized" }, 401);
        const orders = (await env.MAKOLET_KV.get("orders_list", "json")) || [];
        return json({ orders });
      }

      if (path === "/api/orders" && request.method === "POST") {
        const order = await request.json();
        const oid = order && (order.orderId || order.id);
        if (!order || !oid || !Array.isArray(order.lines)) {
          return json({ error: "Invalid order payload" }, 400);
        }
        const orders = (await env.MAKOLET_KV.get("orders_list", "json")) || [];
        const cleanOrder = {
          ...order,
          id: oid,
          orderId: oid,
          status: order.status || "new",
          createdAt: Number(order.createdAt) || Date.now()
        };
        const next = [cleanOrder, ...orders.filter(o => o.orderId !== oid && o.id !== oid)].slice(0, 200);
        await env.MAKOLET_KV.put("orders_list", JSON.stringify(next));
        return json({ ok: true, orderId: oid }, 201);
      }

      const orderMatch = path.match(/^\/api\/orders\/([^/]+)$/);
      if (orderMatch) {
        if (!checkPin(request, env)) return json({ error: "Unauthorized" }, 401);
        const targetId = decodeURIComponent(orderMatch[1]);
        const orders = (await env.MAKOLET_KV.get("orders_list", "json")) || [];

        if (request.method === "PATCH") {
          const patch = await request.json();
          const idx = orders.findIndex(o => o.orderId === targetId || o.id === targetId);
          if (idx === -1) return json({ error: "Order not found" }, 404);
          orders[idx] = { ...orders[idx], ...patch, updatedAt: Date.now() };
          await env.MAKOLET_KV.put("orders_list", JSON.stringify(orders));
          return json({ ok: true, order: orders[idx] });
        }

        if (request.method === "DELETE") {
          const next = orders.filter(o => o.orderId !== targetId && o.id !== targetId);
          await env.MAKOLET_KV.put("orders_list", JSON.stringify(next));
          return json({ ok: true });
        }
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      return json({ error: err?.message || "Server error" }, 500);
    }
  }
};
