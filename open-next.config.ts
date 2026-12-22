import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// This site prerenders its content and has one dynamic contact-form route. It
// does not use ISR or on-demand revalidation, so no additional cache storage
// binding is necessary.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  // Keep off: with Next 16 it made browsers re-request every visible link in an
  // endless loop (seen in production on 22 December 2026).
  enableCacheInterception: false,
});
