# AGENTS.md

Personal site at saucy.tech: Next.js 16 (App Router) on Cloudflare Workers through the OpenNext adapter. Public repository: nothing private goes in commits, PR bodies or comments. See `README.md` for routes, stack and operations.

## Setup

- Node 24.22.1 (`.nvmrc`; `package.json` engines `>=24.22.1 <25`).
- pnpm 10.15.0, pinned by `packageManager` in `package.json`. Use that version (`npx pnpm@10.15.0 ...` if a different pnpm is installed); newer pnpm fails here with `ERR_PNPM_VERIFY_DEPS_BEFORE_RUN`. Don't change the pin as part of unrelated work.
- `pnpm install`, then `pnpm dev` (http://localhost:3000). No environment variables are needed to render the site.

## Check before you push

- `sh scripts/check.sh` is the one check: it installs from the lockfile and runs `pnpm quality:gate` (lint, test typecheck, Jest, CSP drift). CI runs it in the required `Build, Lint & Test` job, then `pnpm build` and `pnpm test:worker`.
- Framework or adapter changes (Next.js, OpenNext, wrangler) also need `pnpm test:worker`, which builds the real Worker and smoke-tests requests locally.
- `.claude/hooks/on-stop.sh` runs the check when an agent stops, only where `CLAUDE_CODE_REMOTE=true` or `CLAUDE_RUN_STOP_CHECKS=1`. On native Windows leave both unset and run the check yourself.

## Rules

- Content: there is no blog here. Devotions are written in the `the-morning-portion` repo; old `/blog/*` links redirect from `next.config.js`.
- CSP lives in `src/utils/security.ts` and is applied in `src/middleware.ts`. Branch only on `NODE_ENV`, never add `'unsafe-eval'` to production, and never add a second CSP through `next.config.js` or a meta tag. `pnpm security:drift` guards this.
- Keep the tested Next.js `~16.5.x` and OpenNext `^1.21.x` pairing together when changing build tooling.
- Deploys: merging to `main` deploys production through Cloudflare Workers Builds; branch pushes upload unpromoted preview versions that share the production Worker's bindings, so signup and payment actions on a preview are real. Agents never run `pnpm deploy`, `wrangler deploy` or `opennextjs-cloudflare deploy`, and never merge PRs.
- The harness files (`.claude/settings.json`, `.claude/hooks/`, `scripts/check.sh`) are denied to agent edits; a person changes them.

## Pull requests

1. Branch from `main`; one focused change per PR.
2. Run `sh scripts/check.sh`. For UI changes, run the `verify` skill (`.claude/skills/verify/SKILL.md`) and share a preview before opening the PR.
3. Open the PR against `main`. The ruleset requires the `Build, Lint & Test` check (strict, branch up to date) and resolved review threads. `Lighthouse` and `Browser QA (non-blocking)` are advisory.
4. Reviewers follow `REVIEW.md`. Merging is the owner's call.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
