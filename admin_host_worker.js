/**
 * Legacy makolet-admin redirect worker:
 * Redirects any old *.workers.dev traffic to the unblocked GitHub Pages admin origin
 * at https://simchatzuf.github.io/makolet-tzivon-admin/.
 */

const NEW_ADMIN_ORIGIN = "https://simchatzuf.github.io/makolet-tzivon-admin/";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = NEW_ADMIN_ORIGIN + (url.search || "") + (url.hash || "");
    return Response.redirect(target, 302);
  }
};
