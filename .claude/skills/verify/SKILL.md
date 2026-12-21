---
name: verify
description: Runs this site locally and exercises the changed page or route to prove it works. Use before calling a change done, or when asked to verify, smoke-test or demo it.
---

# Verify

Tests passing is not the same as the change working. Run the real thing.

- **Start:** `pnpm dev` (Next dev server). For Worker-specific behavior (middleware, CSP, bindings) use `pnpm preview`, which builds and serves the OpenNext Worker locally.
- **Ready when:** `pnpm dev` prints `Ready` and http://localhost:3000 loads; `pnpm preview` serves http://localhost:8787.
- **Test data:** the MDX in `src/posts/` and the data modules in `src/data/`. Lightning and subscribe routes stay inert without local env vars; never point them at real accounts. Branch previews on workers.dev share production bindings, so don't submit forms there.
- **Stop:** Ctrl+C the dev or preview process.

## Steps

1. Run `sh scripts/check.sh` first. If it fails, fix that before going further.
2. Start the site as above, on loopback only.
3. Load the exact page or route the change touched, plus one neighbor it could break. For API routes, `curl` them and check status and body. For CSP or header changes, `curl -sI` the page and read the headers.
4. Record evidence: the command and its output, the URL and what it showed, or a screenshot path.
5. Stop everything you started.

Report what you ran, what you saw and anything you could not check. If the change has a runnable UI and is headed for a PR, share a preview and get the owner's OK before opening it.
