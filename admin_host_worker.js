/**
 * Makolet Tzivon Isolated Owner Admin Host (Cloudflare Worker)
 * Serves admin.html and its assets on https://makolet-admin.makolet-tzivon.workers.dev/
 * backed directly by https://nachmantzuf.github.io/-1, plus edge-cached instant WhatsApp/Meta
 * Open Graph preview HTML and square 300x300 JPEG thumbnail (/admin-og-300.jpg).
 */

const UPSTREAM = "https://nachmantzuf.github.io/-1";

const ADMIN_OG_JPG_B64 = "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";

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
  <meta property="og:image" content="https://makolet-admin.makolet-tzivon.workers.dev/admin-og-300-v2.jpg" />
  <meta property="og:image:secure_url" content="https://makolet-admin.makolet-tzivon.workers.dev/admin-og-300-v2.jpg" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="300" />
  <meta property="og:image:height" content="300" />
  <meta property="og:image:alt" content="ניהול מכולת צבעון" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="ניהול מכולת צבעון" />
  <meta name="twitter:description" content="ממשק ניהול" />
  <meta name="twitter:image" content="https://makolet-admin.makolet-tzivon.workers.dev/admin-og-300-v2.jpg" />
</head>
<body></body>
</html>`;

const BOT_UA_RE = /whatsapp|facebookexternalhit|facebot|meta-externalagent|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|applebot/i;

function decodeOgImageBytes() {
  const bin = atob(ADMIN_OG_JPG_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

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

    if (pathname === "/admin-og-300-v2.jpg" || pathname === "/admin-og-300.jpg" || pathname === "/admin_og_thumb.jpg") {
      const imgBytes = decodeOgImageBytes();
      return new Response(request.method === "HEAD" ? null : imgBytes, {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Length": String(imgBytes.byteLength),
          "Cache-Control": "public, max-age=31536000, immutable",
          "Access-Control-Allow-Origin": "*"
        }
      });
    }

    let upstreamPath = pathname;
    if (pathname === "/" || pathname === "/index.html" || pathname === "/admin.html") {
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
