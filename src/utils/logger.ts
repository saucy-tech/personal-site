type LogLevel = 'info' | 'warn' | 'error';

/**
 * The only fields that reach retained logs. Anything else a caller passes is
 * dropped, because provider bodies, IPs, query values and exception messages can
 * contain subscriber or payment data.
 *
 * To log something new, add it here and give it a sanitizer in FIELD_SANITIZERS.
 */
export interface SafeLogFields {
  /** Route that produced the event, e.g. `/api/subscribe`. */
  endpoint?: string;
  /** HTTP status from an upstream. */
  status?: number;
  /** Why a request was refused. Our own wording, never echoed input. */
  reason?: string;
  /** Rate-limit tier prefix, e.g. `subscribe`. Never the per-client key. */
  key?: string;
  /** Fixed explanatory text. */
  detail?: string;
  /** `error.name`. Never `error.message`, which can quote request data. */
  errorName?: string;
  /** Media type without parameters. */
  contentType?: string;
  /** CSP directive name. */
  directive?: string;
  /** CSP blocked origin, scheme or keyword (`inline`, `eval`). */
  blockedUri?: string;
  /** CSP disposition. */
  disposition?: string;
  /** Path of the page a CSP report is about, without the query. */
  documentPath?: string;
  /** Webmention source host. */
  sourceHost?: string;
  /** Webmention source path, without the query. */
  sourcePath?: string;
  /** Webmention target path, without the query. */
  targetPath?: string;
}

/** Extra keys are accepted so callers can pass context, but they are not logged. */
type LogFields = SafeLogFields & Record<string, unknown>;

const MAX_TEXT_LENGTH = 200;
const REDACTED = '[redacted]';

// Second line of defense for free text: a caller should not put these in an
// allowed field, and if one does it must not be retained.
const PRIVATE_PATTERNS = [
  /[^\s@]+(?:@|%40)[^\s@]+/gi, // email address
  /nostr\+walletconnect:\S+/gi, // wallet credential
  /\bkit_\w+/gi, // Kit API key
  /\bln(?:bc|tb|url)[0-9a-z]{16,}/gi, // Lightning invoice or LNURL
  /\b[0-9a-f]{32,}\b/gi, // payment hash, preimage or hex key
  /\b\d{1,3}(?:\.\d{1,3}){3}\b/g, // IPv4
  /(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}/gi, // IPv6
];

function text(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  // Bound the input before the patterns run, then bound what is kept.
  let safe = value.slice(0, MAX_TEXT_LENGTH * 10).replace(/[\x00-\x1F\x7F]+/g, ' ');
  for (const pattern of PRIVATE_PATTERNS) {
    safe = safe.replace(pattern, REDACTED);
  }
  return safe.trim().slice(0, MAX_TEXT_LENGTH) || undefined;
}

/** For fields with a known shape: anything that does not match is dropped whole. */
function matching(pattern: RegExp) {
  return (value: unknown): string | undefined =>
    typeof value === 'string' && pattern.test(value) ? value : undefined;
}

const FIELD_SANITIZERS: {
  [Field in keyof Required<SafeLogFields>]: (value: unknown) => SafeLogFields[Field];
} = {
  endpoint: text,
  status: (value) => (typeof value === 'number' ? value : undefined),
  reason: text,
  key: matching(/^[a-z][a-z_-]{0,31}$/),
  detail: text,
  errorName: matching(/^[A-Za-z]{1,40}$/),
  contentType: matching(/^[a-z]{1,20}\/[a-z0-9.+-]{1,60}$/),
  directive: matching(/^[a-z-]{1,40}$/),
  blockedUri: text,
  disposition: matching(/^(?:enforce|report)$/),
  documentPath: text,
  sourceHost: text,
  sourcePath: text,
  targetPath: text,
};

function sanitizeFields(fields: LogFields): SafeLogFields {
  return Object.fromEntries(
    Object.entries(FIELD_SANITIZERS)
      .map(([field, sanitize]) => [field, sanitize(fields[field])] as const)
      .filter(([, value]) => value !== undefined)
  );
}

/**
 * Single-line JSON logs for Cloudflare Workers Logs (`wrangler tail`) / grep-friendly monitoring.
 */
export function logStructured(level: LogLevel, event: string, fields: LogFields = {}): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...sanitizeFields(fields),
  });
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export function logApiEvent(
  level: LogLevel,
  endpoint: string,
  event: string,
  fields?: LogFields
): void {
  logStructured(level, event, {
    endpoint,
    ...fields,
  });
}
