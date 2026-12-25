# saucy.tech

**Brandon Sauceda's personal site — products, portfolio, and notes.**

Live at [saucy.tech](https://saucy.tech). Next.js 16 on the App Router, deployed to Cloudflare Workers through the OpenNext adapter. Content is MDX in this repo, compiled to a static data module at build time. Clone it and `pnpm dev` — nothing external is required to run the site locally.

## Why

The things I build live in different places: products on their own domains and open-source work in other people's repos. This site is the one address that holds the record of all of it, and it is deliberately not rented from a platform — the feed, the subscribe endpoint, the webmention receiver, and the Lightning tip address are all routes in this repo, running on infrastructure I control.

## What's on it

| Route | What it is |
|---|---|
| `/` | Landing page — profile, sections, link cards |
| `/portfolio` | Products, tools, open-source contributions, and talks (content in `src/data/projects.ts`) |
| `/notes` | Current interests, AI tools, Bitcoin, and church; `/field-notes` redirects here |
| `/about` | Background |
| `/resume` | Résumé — experience, products, awards, and skills, with a PDF download (content in `src/data/resume.ts`) |
| `/bitcoin`, `/links` | Bitcoin resources and a set of trackers and dashboards |
| `/support` | Lightning tips and family gift links |
| `/privacy` | How the site handles email subscriptions, preferences, and technical data |
| `/oura-health` | Disclosure page for a private Oura health-data integration, plus its privacy and terms pages |

API routes under `src/app/api/`: BTC price proxy, Lightning invoice and LNURL-pay callback, email subscribe, webmention receiver, and a CSP violation report sink. Sitemap at `src/app/sitemap.ts`. The former blog redirects in `next.config.js`: devotions and the RSS feed to morningportion.com, everything else to `/`.

## Run it

Requires Node 24.22.1 (see `.nvmrc`) and pnpm at the version declared by
`packageManager` in `package.json` (currently 10.15.0). Install pnpm before
running the setup below; Corepack is optional when pnpm is installed directly.

```bash
git clone https://github.com/saucy-tech/personal-site.git
cd personal-site
pnpm install
pnpm dev
```

Open http://localhost:3000. No environment variables are needed for the site to render; the Lightning and subscribe routes stay inert until the vars below are set.

## Stack

- **Framework** — Next.js 16 (App Router, Turbopack), React 19, TypeScript 6
- **Styling** — Tailwind CSS 4; dark mode via a theme toggle
- **Payments** — Lightning via the Alby SDK over Nostr Wallet Connect
- **Testing** — Jest and React Testing Library
- **Hosting** — Cloudflare Workers via the [OpenNext adapter](https://opennext.js.org/cloudflare)

## Quality gate

`pnpm quality:gate` is the check to run before pushing. CI runs the same command, then the build and the Worker smoke test. It covers:

```
pnpm lint
pnpm test
pnpm security:drift        # production CSP has not regressed
```

## Cloudflare runtime compatibility

Next.js, eslint-config-next, and the bundle analyzer use `~16.5.3` with
OpenNext `^1.21.2`. Keep that tested pairing when changing build tooling.
A successful Next build or Worker upload does not exercise request handling.
Run `pnpm test:worker` to build the actual Worker and check read-only requests
locally; CI also runs this smoke test. Framework or adapter upgrades require
both the Worker smoke test and deployed preview to pass.

The October 2026 Node/Undici verification and approval-gated release/rollback
steps are in [the security runbook](docs/runbooks/node-october-2026.md).

## Deploy

Cloudflare Workers Builds deploys on push through the Git integration. Non-production branches upload a version without promoting it to `saucy.tech`; merges to `main` go to production.

To test a PR, open its **Workers Builds: personal-site** check after it succeeds and follow the version preview URL. Branch aliases point to the latest successful upload for that branch; version URLs pin one upload. For example, PR #316 uses `https://t3code-audit-site-design-personal-site.brandonsauceda.workers.dev`.

`preview_urls: true` intentionally makes these rendered previews public. This does not change GitHub repository visibility; a public preview also works with a private repository. The production `personal-site.brandonsauceda.workers.dev` alias remains disabled. Previews share this Worker's backend bindings, so signup and payment actions are real; the preview is for browsing and layout review unless an end-to-end action is intended. Worker rate limits and CPU limits still apply, but zone-level rules for `saucy.tech` do not apply to `workers.dev`.

Version uploads do not change the Worker's routing switch. If bootstrapping previews for a Worker with preview routing disabled, enable **Settings → Domains & Routes → Version/Preview URLs** once as well as setting `preview_urls: true` in the repo. Subsequent production deploys retain that setting. See [Cloudflare version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/).

Manual production deploy:

```bash
pnpm deploy
```

## Operations

### Content Security Policy

The CSP is generated per request in [`src/middleware.ts`](src/middleware.ts) from [`src/utils/security.ts`](src/utils/security.ts), so local dev and the Worker behave the same way. The policy branches on `NODE_ENV`, not on hosting-platform variables: `next dev` allows `'unsafe-eval'` for React Refresh, and every other environment — including anything unrecognized — fails closed to the strict policy, which drops `'unsafe-eval'` and adds `upgrade-insecure-requests`.

That branch used to key on `VERCEL`/`VERCEL_ENV`, which do not exist on Cloudflare Workers, so production quietly served the development policy after the migration until it was caught on 2026-06-12. Platform-specific environment detection is the failure mode to avoid here.

`pnpm security:drift` forces the production branch and fails if `'unsafe-eval'` reappears or `upgrade-insecure-requests` goes missing; `src/utils/security.test.ts` pins both branches. Add new external origins to the explicit directives in `src/utils/security.ts` — do not add a second CSP via `next.config.js` or a meta tag, and do not reintroduce `'unsafe-eval'` to fix a blocked script.

Verify with `curl -sI https://saucy.tech | grep -i content-security-policy`, or `pnpm preview` and the same curl against http://localhost:8787.

### Devotions

Devotions, their emails and their podcast live in the `the-morning-portion` repo. The recordings in `public/audio/` are the only copies of two episodes, kept at their original URLs.

### Résumé PDF

`/Brandon_Sauceda_Resume.pdf` in `public/` is copied from the Career-Dev packet and regenerated there, not edited here.

### Seasonal features

The winter falling-snow animation and the galaxy background were deleted on 2026-09-26. To bring either back, restore `src/components/Snowflakes.tsx`, `ClientSnowflakes.tsx`, `GalaxyBackground.tsx`, and `ClientGalaxyBackground.tsx` from git history before PR #320, then render them from `src/app/layout.tsx`.

### Environment variables

None are required to run the site locally. Set these to exercise the corresponding routes:

```bash
NOSTR_WALLET_CONNECT_URL=      # required for Lightning invoices
LNURL_MIN_SENDABLE=1000        # optional LNURL-pay tuning
LNURL_MAX_SENDABLE=1000000000
LNURL_COMMENT_ALLOWED=280
LNURL_METADATA_TEXT=
LNURL_METADATA_DESC=

NEXT_PUBLIC_APP_URL=           # site URL, used for OpenGraph and absolute links
SITE_URL=                      # optional canonical override

CONVERTKIT_API_KEY=            # email subscription
CONVERTKIT_FORM_ID=

UPSTASH_REDIS_REST_URL=        # optional distributed rate limiting
UPSTASH_REDIS_REST_TOKEN=
ENABLE_CSP_VIOLATION_REPORTS=0 # optional CSP reporting toggles
CSP_REPORT_ONLY=0
SENTRY_DSN=                    # optional error monitoring
```

Runbooks live in [`docs/`](./docs).

## Contributing

It is my personal site, so I am not looking for features — but if something is broken, an issue or a PR is welcome. Run `pnpm quality:gate` before pushing.

## License

MIT.
