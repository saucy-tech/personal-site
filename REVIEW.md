# Review guide

Reviewers, human or agent, read this before reviewing a change here. Merging to `main` deploys production, so a bug that passes review ships.

## What counts as a failure in this repo

- The production CSP weakens: `'unsafe-eval'` or a third-party origin reaches the strict policy, `upgrade-insecure-requests` goes missing, the policy branches on anything but `NODE_ENV`, or a second CSP appears outside `src/utils/security.ts`.
- An API route under `src/app/api/` (Lightning invoice, LNURL callback, subscribe, webmention, CSP report) accepts unvalidated input, leaks a secret or upstream error into a response, or calls an external service from a new path.
- A public URL that exists today (`/blog/*`, `/daily-word/*`, `/notes`, RSS, sitemap) changes or disappears without a redirect.
- `src/utils/posts-data.generated.ts` is edited by hand instead of the MDX in `src/posts/`.
- Next.js, OpenNext or wrangler changes without `pnpm test:worker` evidence, or `wrangler.jsonc` changes routes, bindings or preview settings without saying why.
- A secret, `.env` value, personal path or account identifier lands in a tracked file (this repo is public).

## How to report

- Cite every finding as `path:line` with the evidence: the input, the state and the wrong result.
- Name the pattern when the same mistake appears in more than one place; one finding, all locations.
- Rank P1 (breaks a failure above), P2 (likely bug), P3 (nit). Report at most 5 P3 nits.

## Skip

- `pnpm-lock.yaml`, `src/utils/posts-data.generated.ts` and other generated files.
- Anything CI already checks: lint, types and the suites `scripts/check.sh` runs (`pnpm quality:gate`).
