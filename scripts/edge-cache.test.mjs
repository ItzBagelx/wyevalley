import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { applyCachePolicy } from "../edge-cache-policy.mjs";

function run(path, { status = 200, headers = {}, method = "GET" } = {}) {
  return applyCachePolicy(
    new Request(`https://wyedesign.co.uk${path}`, { method }),
    new Response(null, { status, headers }),
  );
}
const edge = (response) => response.headers.get("Cloudflare-CDN-Cache-Control");

test("static pages are kept at the edge but revalidated by browsers", () => {
  const result = run("/work", { headers: { Vary: "rsc" } });
  assert.match(edge(result), /^public, max-age=\d+$/);
  assert.equal(result.headers.get("Cache-Control"), "public, max-age=0, no-cache, must-revalidate");
  assert.match(result.headers.get("Vary"), /^rsc, Next-Router-State-Tree/);
});

for (const [name, path, options] of [
  ["redirects", "/", { status: 301, headers: { Location: "https://wyedesign.co.uk/" } }],
  ["server errors", "/", { status: 500 }],
  ["missing pages", "/nope", { status: 404 }],
  ["responses that set cookies", "/", { headers: { "Set-Cookie": "a=b" } }],
  ["form submissions", "/api/submit", { method: "POST" }],
]) {
  test(`${name} are never stored`, () => assert.equal(edge(run(path, options)), "no-store"));
}

test("every sitemap page is in the static list", () => {
  const sitemap = readFileSync(new URL("../src/app/sitemap.ts", import.meta.url), "utf8");
  for (const [, path] of sitemap.matchAll(/["'](\/[a-z-]*)["']/g)) {
    assert.notEqual(edge(run(path)), "no-store", path);
  }
});
