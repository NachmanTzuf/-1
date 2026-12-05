/**
 * Makolet Tzivon Isolated Owner Admin Host (Cloudflare Worker)
 * Serves admin.html and its assets on https://makolet-admin.makolet-tzivon.workers.dev/
 * backed directly by https://nachmantzuf.github.io/-1 so Git pushes stay single-source-of-truth
 * while giving the Owner Admin PWA a completely separate origin, WebAPK, icon, and splash screen.
 */

const UPSTREAM = "https://nachmantzuf.github.io/-1";

function cacheHeaderFor(pathname) {
  if (
    pathname === "/" ||
    pathname.endsWith(".html") ||
    pathname.endsWith(".js") ||
    pathname.endsWith(".json")
  ) {
    return "no-cache, must-revalidate";
  }
  return "public, max-age=86400";
}

function contentTypeFor(pathname, upstreamType) {
  if (pathname === "/" || pathname.endsWith(".html")) return "text/html; charset=utf-8";
  if (pathname.endsWith("-manifest.json") || pathname === "/manifest.json") return "application/manifest+json; charset=utf-8";
  if (pathname.endsWith(".json")) return "application/json; charset=utf-8";
  if (pathname.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) return "image/jpeg";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  return upstreamType || "application/octet-stream";
}

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const url = new URL(request.url);
    const pathname = url.pathname || "/";

    // Never expose storefront service worker or storefront index HTML on the admin origin
    if (pathname === "/sw.js" || pathname === "/favicon.ico") {
      if (pathname === "/sw.js") {
        return new Response("Not Found", { status: 404 });
      }
    }

    let upstreamPath = pathname;
    if (pathname === "/" || pathname === "/index.html" || pathname === "/admin.html") {
      upstreamPath = "/admin.html";
    } else if (pathname === "/manifest.json" || pathname === "/admin-manifest.json") {
      upstreamPath = "/admin-manifest.json";
    } else if (pathname === "/favicon.ico") {
      upstreamPath = "/admin_icon_192.png";
    }

    const targetUrl = `${UPSTREAM}${upstreamPath}${url.search || ""}`;
    const upstreamRes = await fetch(targetUrl, {
      method: request.method,
      cf: { cacheTtl: 0, cacheEverything: false }
    });

    const headers = new Headers(upstreamRes.headers);
    headers.set("Content-Type", contentTypeFor(upstreamPath, headers.get("Content-Type")));
    headers.set("Cache-Control", cacheHeaderFor(upstreamPath));
    headers.delete("Set-Cookie");
    if (upstreamPath === "/admin-sw.js") {
      headers.set("Service-Worker-Allowed", "/");
    }

    return new Response(request.method === "HEAD" ? null : upstreamRes.body, {
      status: upstreamRes.status,
      headers
    });
  }
};
