import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Pages render per request because their scripts need the
// per-request CSP nonce (see src/app/layout.tsx). API routes are dynamic too. Only
// the share images, sitemap.xml and robots.txt are prerendered. Nothing
// revalidates, so the read-only cache suffices for those.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
