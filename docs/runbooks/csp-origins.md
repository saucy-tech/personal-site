# CSP Origins Runbook

## Purpose

Keep the Content Security Policy in `src/utils/security.ts` no wider than what the
browser actually loads. `scripts/check-security-drift.ts` (`pnpm security:drift`) pins
`img-src`, `font-src`, `connect-src`, `media-src` and `worker-src`, and fails if any
directive allows another origin, a bare scheme other than `data:`/`blob:`, or
`'unsafe-inline'` in `script-src`/`script-src-elem`. Widening the policy fails CI until
this page is regenerated to justify it.

## Cross-origin requests the built site makes

None. Crawled 2026-12-15 against the OpenNext Worker (`wrangler dev --local`): every
`<loc>` in `/sitemap.xml` plus `/oura-health`, `/oura-health/privacy`,
`/oura-health/terms` and a 404 page (83 pages), each scrolled to the bottom, with the tip
jar on `/support` exercised ("Tip me" clicked, QR rendered), the subscribe form submitted,
a client-side navigation, all 20 `/notes` icons decoded and both devotion recordings
played. Zero third-party requests, zero CSP violations, zero page errors.

What each directive still allows, and why:

| Directive                       | Value                          | Needed by                                                                                                                                                                          |
| ------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `script-src`, `script-src-elem` | `'self' 'nonce-…'`             | Next.js chunks and its inline bootstrap scripts. Every page renders per request, so Next.js stamps the middleware nonce on all of them (1,564 scripts checked, 0 without a nonce). |
| `style-src`                     | `'self' 'unsafe-inline' data:` | Inline `style` attributes from React and Tailwind.                                                                                                                                 |
| `img-src`                       | `'self' data: blob:`           | All images are same-origin, including the `/notes` icons in `public/icons/tools/`.                                                                                                 |
| `font-src`                      | `'self' data:`                 | `next/font` self-hosts fonts under `/_next/static`.                                                                                                                                |
| `connect-src`                   | `'self'`                       | The tip jar calls `/api/btcusd` and `/api/invoice`; the subscribe form calls `/api/subscribe`. `next dev` HMR (`ws://127.0.0.1:<port>`) is same-origin too.                        |
| `media-src`                     | `'self'`                       | Devotion audio in `public/audio/` (e.g. `/blog/2026-05-08-till-he-come`).                                                                                                          |
| `worker-src`                    | `'none'`                       | No page starts a web or service worker. The canvas animations that needed `blob:` workers are gone, and so is `child-src`.                                                         |

Notes:

- The Nostr relay WebSocket (`src/utils/nwc-client.ts`) and the Coinbase/Kraken price
  lookups run inside route handlers on the Worker, so `wss:` and `https:` are never
  needed in `connect-src`.
- `images.remotePatterns` in `next.config.js` is empty and no post loads a remote image.
- Removing `'unsafe-inline'` from `script-src` depends on per-request rendering. If a page
  is ever statically prerendered, its inline scripts carry no nonce and will be blocked;
  the crawl below catches that as `script-src-elem inline` violations.
- The `x-nonce` header is set only on the request forwarded to Next.js, never on the
  response.

## Regenerating the table

1. `pnpm build:worker`, then `pnpm exec wrangler dev --local --port <free port>`.
   (`pnpm build && pnpm start` also works but does not exercise the Worker runtime.)
2. Write a throwaway Playwright script (do not commit it) that fetches `/sitemap.xml`,
   visits each `<loc>` (rewritten to the local origin) plus the `/oura-health` routes,
   records every request and WebSocket whose origin differs from the site (abort them,
   and fulfil `/api/btcusd`, `/api/invoice` and `/api/subscribe` locally so nothing calls
   a live upstream), and collects `securitypolicyviolation` events through an
   `addInitScript` listener. On `/support`, click "Tip me" and wait a few seconds.
3. Add a positive control at the end: inject an inline script, a cross-origin image and a
   `blob:` worker, and confirm all three are reported. A crawl that reports nothing
   without this proves nothing.
4. Count `<script>` tags without a `nonce` attribute in the served HTML; it must be zero.
5. Compare with `getSecurityHeaders()`. Remove sources no page uses; add one only if a
   page reports a violation without it. Update `REQUIRED_CSP_SUBSTRINGS` to match, run
   `pnpm security:drift` and `pnpm check`, and rewrite the table above with the new date.
