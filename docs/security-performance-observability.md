# Security and Performance Observability

The site runs on Cloudflare Workers through OpenNext. Logs go to Workers Logs
(`observability` in `wrangler.jsonc`) and can be streamed with `pnpm exec wrangler tail`.

## Alert thresholds

- `security_rate_limit_exceeded` spikes: alert when 429 responses exceed 50/minute for 5 minutes.
- API error rate: alert when any endpoint (`/api/invoice`, `/api/subscribe`, `/api/btcusd`, `/api/lnurlp/brandon/callback`) exceeds 5% 5xx over 10 minutes.
- Payment provider failures: alert when invoice creation or lookup errors exceed 10 in 10 minutes.
- Upstream timeout saturation: alert when 504 responses exceed 20 in 10 minutes.
- `btcusd_served_stale` for more than 10 minutes: both price sources are down.
- Any `rate_limit_backend_error` or `rate_limit_per_isolate_fallback`: the rate-limiting binding is failing or missing.

## Verification checklist

- Run `pnpm quality:gate` (lint, tests, content checks, `security:drift`), `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:worker` before release.
- Exercise all public API routes with valid and invalid payloads.
- Validate CSP is present once, includes the per-request nonce in `script-src`, has no `'unsafe-inline'` in `script-src`, and allows no third-party origin (`pnpm security:drift` checks the last two).
- Validate `x-nonce` is not on the response (`src/middleware.ts` forwards it on the request only).
- Validate the middleware matcher excludes static assets.
- Confirm `/api/btcusd` responds with `Cache-Control` and `X-Cache-Status` (`HIT`, `MISS` or `STALE`).
- Confirm 429 responses report the tier's limit in `X-RateLimit-Limit` (5 for subscribe, 10 for invoice, 60 otherwise).
- If `ENABLE_CSP_VIOLATION_REPORTS=1`, confirm `/api/csp-report` returns `204` and logs `csp_violation_report`.
- Confirm `/api/webmention` accepts only an http(s) `source` and an on-site `target` that differ, and logs `webmention_received`.

## Security/runtime toggles

- `SITE_URL` overrides `NEXT_PUBLIC_APP_URL` for canonical metadata and absolute URLs.
- Rate limiting uses the `RATE_LIMITER_*` bindings in `wrangler.jsonc`. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are a secondary backend; without either, the app falls back to in-memory buckets per isolate and logs `rate_limit_per_isolate_fallback`.
- `ENABLE_CSP_VIOLATION_REPORTS=1` adds `report-uri` pointing at `/api/csp-report`.
- `CSP_REPORT_ONLY=1` duplicates the active CSP into `Content-Security-Policy-Report-Only`.
- `SENTRY_DSN` enables Sentry initialization in `src/instrumentation.ts`.

## Structured events

`src/utils/logger.ts` keeps only the fields in `SafeLogFields`. Everything else a caller passes, including IPs, emails, provider bodies and exception messages, is dropped, and free-text fields are scrubbed of emails, IPs, keys and invoices.

Primary API observability events:

- Subscribe (Kit v4): `kit_create_subscriber_error`, `kit_invalid_subscriber_payload`, `kit_add_to_form_error`, `convertkit_timeout`, `convertkit_request_failed`, `subscribe_unhandled_error`
- BTC/USD (Coinbase, then Kraken): `coinbase_*` / `kraken_*` with suffixes `_error_response`, `_invalid_payload`, `_timeout`, `_request_failed`; `btcusd_served_stale`, `btcusd_unhandled_error`
- Security: `security_rate_limit_exceeded`, `security_invalid_input`, `security_suspicious_request`, `rate_limit_backend_error`, `rate_limit_per_isolate_fallback`
- Webmention/CSP: `webmention_received`, `csp_violation_report`, `csp_report_ignored`

See `docs/runbooks/api-incident-response.md` for triage flow.
