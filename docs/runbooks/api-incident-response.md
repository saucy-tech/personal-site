# API Incident Response Runbook

## Scope

- `/api/subscribe`
- `/api/invoice`
- `/api/btcusd`
- `/api/lnurlp/brandon/callback`
- `/api/csp-report`
- `/api/webmention`

## Fast Triage (first 10 minutes)

- Confirm the current Worker version and recent deploys in the Cloudflare dashboard
  (Workers & Pages → the site → Deployments).
- Check request failure rate and status-code breakdown by endpoint (Workers Logs or
  `pnpm exec wrangler tail --format json`).
- Inspect structured logs for `event` values ending in `_error`, `_error_response`,
  `_timeout`, `_failed`, or `unhandled_error`.
- Decide whether the issue is internal (app logic) or upstream (Kit, Coinbase/Kraken,
  NWC wallet relay, the rate-limiting binding).

Logs are single-line JSON from `src/utils/logger.ts`. Only the allowlisted fields in
`SafeLogFields` are retained (`endpoint`, `status`, `reason`, `key`, `errorName`, CSP and
webmention fields, …). Client IPs, emails, provider bodies and exception messages are
dropped by design, so do not expect them during triage.

## Structured Log Queries

- Subscribe (Kit v4) failures: filter `event` in:
  - `kit_create_subscriber_error` (`status` = Kit's HTTP status)
  - `kit_invalid_subscriber_payload`
  - `kit_add_to_form_error`
  - `convertkit_timeout`
  - `convertkit_request_failed` (`errorName`)
  - `subscribe_unhandled_error`
- BTC/USD failures (`<source>` is `coinbase` or `kraken`):
  - `<source>_error_response`, `<source>_invalid_payload`, `<source>_timeout`,
    `<source>_request_failed`
  - `btcusd_served_stale` (both sources failed; a cached price under 30 minutes old was served)
  - `btcusd_unhandled_error`
- Rate limiting and abuse:
  - `security_rate_limit_exceeded`, `security_invalid_input` (`reason`),
    `security_suspicious_request`
  - `rate_limit_backend_error` (the binding threw; requests are denied)
  - `rate_limit_per_isolate_fallback` (no binding and no Upstash; limits are per isolate)
- Reporting endpoints:
  - `csp_violation_report` (`directive`, `blockedUri`, `documentPath`, `disposition`)
  - `csp_report_ignored` (`reason`, `contentType`)
  - `webmention_received` (`sourceHost`, `sourcePath`, `targetPath`)

## Endpoint-Specific Playbooks

### `/api/subscribe`

- `503 Service temporarily unavailable`: verify the `CONVERTKIT_API_KEY` (a Kit v4 key) and
  `CONVERTKIT_FORM_ID` secrets.
- `400` with "Please check your email address": Kit returned 422 for the address. A spike
  is usually bots; check `security_rate_limit_exceeded` too.
- Elevated `502`: check `status` on `kit_create_subscriber_error` / `kit_add_to_form_error`
  for upstream changes (401 = bad key, 404 = wrong form ID).
- Elevated `504`: upstream timeout; monitor recovery.
- The response is `{ success: true }` whether or not the address was already on the form,
  so the endpoint cannot be used to check who is subscribed. Keep it that way.

### `/api/btcusd`

- Coinbase is primary and Kraken is the fallback, each with a 4-second timeout. Concurrent
  requests in an isolate share one lookup.
- `X-Cache-Status: STALE` or `btcusd_served_stale`: both sources failed and the last good
  price (under 30 minutes old) is being served with a 15-second cache. Check both sources'
  `_error_response` / `_timeout` events.
- `<source>_invalid_payload`: response shape drift; patch `readPrice` in the route.
- `504` spikes with no stale price: both sources are timing out and the isolate has no
  recent price. The edge cache (`stale-if-error=1800`) usually covers this for visitors.
- CoinGecko is not an option: its WAF blocks fetches from Workers.

### `/api/invoice` and `/api/lnurlp/*`

- Validate `NOSTR_WALLET_CONNECT_URL` presence and freshness.
- Confirm payment hash lookups still return parseable responses.
- Watch for suspicious-request and invalid-input spikes (abuse vs. product issue).

### `/api/csp-report`

- Traffic should be low and only present when `ENABLE_CSP_VIOLATION_REPORTS=1`.
- Always returns `204`, except `429` when rate limited. Bodies over 16 KiB, non-JSON
  bodies and unsupported content types are logged as `csp_report_ignored`.
- Accepts `application/csp-report` (`report-uri`) and `application/reports+json`
  (Reporting API).
- A burst of `csp_violation_report` for one `directive` right after a deploy means the
  policy blocks something real; see `docs/runbooks/csp-origins.md`.

### `/api/webmention`

- `202` accepted, `400` invalid pair (missing, non-http(s) `source`, off-site `target`, or
  `source` and `target` naming the same page), `413` body over 16 KiB, `415` unsupported
  content type, `429` rate limited.
- The route logs and accepts but does not fetch the source or persist mentions. Treat spikes
  as abuse or an integration attempt.

## Rate limits

`rateLimit()` uses the Workers rate-limiting bindings in `wrangler.jsonc`
(`RATE_LIMITER_SUBSCRIBE` 5/min, `RATE_LIMITER_INVOICE` 10/min, `RATE_LIMITER_API`
60/min, keyed by client IP), then Upstash if configured, then a per-isolate in-memory
fallback capped at 5,000 callers. `429` responses carry the tier's real
`X-RateLimit-Limit`.

## Mitigation Checklist

- Reduce blast radius: roll back with `wrangler rollback` or ship a temporary fallback
  response if needed.
- Preserve security controls (rate limiting, request size checks) during mitigation.
- Add or update tests before final fix deploy.
- Capture incident notes and root-cause summary in `docs/security-performance-observability.md`.

## Exit Criteria

- Error rate back within baseline for 30+ minutes.
- No active timeout spikes.
- Structured logs show normal success/error ratio.
- Follow-up issue created for permanent prevention work.
