# Makolet Tzivon HaSal HaYarok PWA Bundle

Complete standalone Progressive Web App package for **Makolet Tzivon** (Kibbutz Tzivon, Autosoft 20 store code `e33b`).

## Included Files

1. `index.html`: Self contained storefront PWA with all 494 unique SKUs across 35 categories, Bar'am Oak Forest visual theme, 4 category centered snap carousel, unified 6 strip Liquid Glass menu, Google sign in persistence, and SHVA `J5` credit card clearing terminal.
2. `manifest.json`: W3C Web App Manifest configured for Hebrew RTL standalone display, home screen shortcuts (`#cart`, `#weekly`, `#hours`), and adaptive maskable icons.
3. `sw.js`: Offline capable Service Worker caching the app shell, catalog JSON, typography, and product packaging photos.
4. `icons/`: Home screen PNG icons (`64x64`, `180x180` Apple Touch, `192x192`, `512x512`, and `512x512` maskable).
5. `data/catalog_e33b.json`: Clean JSON export of all 35 categories and 494 deduplicated store SKUs.
6. `cloudflare_worker_bridge/worker.js` and `wrangler.toml`: Exact 15 line Cloudflare Worker bridge for relaying order and `J5` clearing payloads directly to `cashontab4.co.il` (`code=e33b`).

## Quick Deployment Steps

1. Upload the root folder (`index.html`, `manifest.json`, `sw.js`, `icons/`, `data/`) to Cloudflare Pages, Netlify, Vercel, or any HTTPS static host.
2. Inside `cloudflare_worker_bridge/`, run `npx wrangler deploy` (optionally setting `npx wrangler secret put POS_API_KEY` if required by Autosoft).
3. Open the live app, tap the top right menu button, open `הגדרות`, paste the deployed Worker HTTPS URL into the CashOnTab4 Bridge field, and tap save.
