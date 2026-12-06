/**
 * Makolet Tzivon Isolated Owner Admin Host (Cloudflare Worker)
 * Serves admin.html and its assets on https://makolet-admin.makolet-tzivon.workers.dev/
 * (plus /app alias for WhatsApp cache bypass) backed directly by https://nachmantzuf.github.io/-1,
 * with edge-direct HTML OG tags pointing to our compact 256x256 JPEG (/admin-og-256.jpg).
 */

const UPSTREAM = "https://nachmantzuf.github.io/-1";

const ADMIN_OG_HTML = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>ניהול מכולת צבעון</title>
  <meta name="description" content="ממשק ניהול" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="ניהול מכולת צבעון" />
  <meta property="og:locale" content="he_IL" />
  <meta property="og:title" content="ניהול מכולת צבעון" />
  <meta property="og:description" content="ממשק ניהול" />
  <meta property="og:url" content="https://makolet-admin.makolet-tzivon.workers.dev/" />
  <meta property="og:image" content="https://makolet-admin.makolet-tzivon.workers.dev/admin-og-256.jpg" />
  <meta property="og:image:secure_url" content="https://makolet-admin.makolet-tzivon.workers.dev/admin-og-256.jpg" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="256" />
  <meta property="og:image:height" content="256" />
  <meta property="og:image:alt" content="ניהול מכולת צבעון" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="ניהול מכולת צבעון" />
  <meta name="twitter:description" content="ממשק ניהול" />
  <meta name="twitter:image" content="https://makolet-admin.makolet-tzivon.workers.dev/admin-og-256.jpg" />
</head>
<body></body>
</html>`;

const BOT_UA_RE = /whatsapp|facebookexternalhit|facebot|meta-externalagent|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|applebot/i;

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

    if (pathname === "/sw.js") {
      return new Response("Not Found", { status: 404 });
    }

    let upstreamPath = pathname;
    if (
      pathname === "/" ||
      pathname === "/index.html" ||
      pathname === "/admin.html" ||
      pathname === "/app" ||
      pathname === "/app/"
    ) {
      const ua = request.headers.get("User-Agent") || "";
      if (BOT_UA_RE.test(ua)) {
        const htmlBytes = new TextEncoder().encode(ADMIN_OG_HTML);
        return new Response(request.method === "HEAD" ? null : htmlBytes, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Length": String(htmlBytes.byteLength),
            "Cache-Control": "public, max-age=300",
            "Vary": "User-Agent"
          }
        });
      }
      upstreamPath = "/admin.html";
    } else if (
      pathname === "/admin-og-256.jpg" ||
      pathname === "/admin-og-300-v2.jpg" ||
      pathname === "/admin-og-300.jpg" ||
      pathname === "/admin_og_thumb.jpg"
    ) {
      upstreamPath = "/admin-og-256.jpg";
    } else if (pathname === "/manifest.json" || pathname === "/admin-manifest.json") {
      upstreamPath = "/admin-manifest.json";
    } else if (pathname === "/favicon.ico") {
      upstreamPath = "/admin_icon_192.png";
    }

    const isOgImg = upstreamPath === "/admin-og-256.jpg";
    const targetUrl = UPSTREAM + upstreamPath + (isOgImg ? "?v=256" : (url.search || ""));
    const upstreamRes = await fetch(targetUrl, {
      method: request.method,
      cf: isOgImg
        ? { cacheTtlByStatus: { "200-299": 86400, "404": 0, "500-599": 0 }, cacheEverything: true }
        : { cacheTtl: 0, cacheEverything: false }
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
