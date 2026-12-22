/**
 * What Cloudflare's Workers Cache (`cache.enabled` in wrangler.jsonc) may keep.
 *
 * Deny by default:
 * - Only successful GET/HEAD responses for the static paths below are stored.
 *   Add new static pages here; a missing entry is only slower, never wrong.
 * - Everything else (redirects, errors, 404s, /api) is marked `no-store`. The
 *   cache key does not include the hostname, so a stored redirect could
 *   otherwise be replayed on the wrong host and loop.
 * - The key includes the Worker version, so every deploy starts fresh.
 */
const EDGE_TTL_SECONDS = 60 * 60 * 24 * 30;

const STATIC_PATHS = new Set([
  "/",
  "/about",
  "/contact",
  "/pricing",
  "/privacy-policy",
  "/small-business-web-design",
  "/terms",
  "/web-design-hereford",
  "/website-cost-guide",
  "/website-hosting-maintenance",
  "/websites-for-trades",
  "/work",
  "/robots.txt",
  "/sitemap.xml",
]);

// Next serves both HTML and client-navigation payloads from the same URL.
const NEXT_VARY = [
  "RSC",
  "Next-Router-State-Tree",
  "Next-Router-Prefetch",
  "Next-Router-Segment-Prefetch",
];

export function applyCachePolicy(request, response) {
  const { pathname } = new URL(request.url);
  const cacheable =
    (request.method === "GET" || request.method === "HEAD") &&
    response.status === 200 &&
    !response.headers.has("Set-Cookie") &&
    STATIC_PATHS.has(pathname);

  const result = new Response(response.body, response);

  if (!cacheable) {
    result.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
    return result;
  }

  // Edge keeps the page; browsers still revalidate, so deploys show at once.
  result.headers.set(
    "Cloudflare-CDN-Cache-Control",
    `public, max-age=${EDGE_TTL_SECONDS}`,
  );
  result.headers.set("Cache-Control", "public, max-age=0, no-cache, must-revalidate");

  const vary = (result.headers.get("Vary") ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const seen = new Set(vary.map((name) => name.toLowerCase()));
  for (const name of NEXT_VARY) {
    if (!seen.has(name.toLowerCase())) vary.push(name);
  }
  result.headers.set("Vary", vary.join(", "));

  return result;
}
