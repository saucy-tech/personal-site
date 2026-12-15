import { SECURITY_CONSTANTS } from './security';

// The address people type into a wallet. LUD-16 wallets compare it with the
// text/identifier metadata entry, so it stays fixed even where SITE_URL differs.
export const LIGHTNING_ADDRESS = 'brandon@saucy.tech';

// LNURL-p configuration with security enhancements
export const LNURL_CONFIG = {
  minSendable: Math.max(
    parseInt(process.env.LNURL_MIN_SENDABLE || '1000'),
    SECURITY_CONSTANTS.MIN_AMOUNT_SATS * 1000
  ), // msats
  maxSendable: Math.min(
    parseInt(process.env.LNURL_MAX_SENDABLE || '1000000000'),
    SECURITY_CONSTANTS.MAX_AMOUNT_SATS * 1000
  ), // msats
  commentAllowed: Math.min(
    parseInt(process.env.LNURL_COMMENT_ALLOWED || '280'),
    SECURITY_CONSTANTS.MAX_COMMENT_LENGTH
  ), // characters
  tag: 'payRequest',
  metadata: JSON.stringify([
    ['text/plain', process.env.LNURL_METADATA_TEXT || 'Tip to brandon'],
    ['text/long-desc', process.env.LNURL_METADATA_DESC || 'Lightning tip jar for brandon'],
    ['text/identifier', LIGHTNING_ADDRESS],
  ]),
} as const;

// Browser wallets call both LNURL endpoints cross-origin (LUD-01).
export const LNURL_CORS_HEADERS = { 'Access-Control-Allow-Origin': '*' } as const;

/** Answer a CORS preflight. Export it as `OPTIONS` from each LNURL route. */
export function lnurlPreflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...LNURL_CORS_HEADERS,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    },
  });
}

/**
 * LUD-06: the invoice must commit to the SHA-256 of the exact metadata string
 * the wallet was served. Returned as lowercase hex, the form NIP-47 expects.
 */
export async function getLnurlDescriptionHash(): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(LNURL_CONFIG.metadata)
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Parse the callback's `amount` query value: plain decimal digits only, in msats. */
export function parseLnurlAmount(
  raw: string
): { valid: true; amountMsats: number } | { valid: false; error: string } {
  if (!/^\d+$/.test(raw)) {
    return { valid: false, error: 'Amount must be a positive integer.' };
  }
  const amountMsats = Number(raw);
  const { valid, error } = validateLnurlAmount(amountMsats);
  return valid ? { valid: true, amountMsats } : { valid: false, error: error ?? 'Invalid amount.' };
}

// Enhanced validation function with security checks
export function validateLnurlAmount(amountMsats: number): { valid: boolean; error?: string } {
  // Basic type and value validation
  if (!Number.isInteger(amountMsats) || amountMsats <= 0) {
    return { valid: false, error: 'Amount must be a positive integer.' };
  }

  // Check for unreasonably large numbers (potential DoS)
  if (amountMsats > Number.MAX_SAFE_INTEGER) {
    return { valid: false, error: 'Amount too large.' };
  }

  // Invoices are issued in whole satoshis
  if (amountMsats % 1000 !== 0) {
    return { valid: false, error: 'Amount must be a whole number of satoshis (1000 msats).' };
  }

  // Range validation
  if (amountMsats < LNURL_CONFIG.minSendable || amountMsats > LNURL_CONFIG.maxSendable) {
    return {
      valid: false,
      error: `Amount must be between ${LNURL_CONFIG.minSendable} and ${LNURL_CONFIG.maxSendable} msats.`,
    };
  }

  return { valid: true };
}

const ATTEMPT_WINDOW_MS = 30 * 60 * 1000;
const MIN_ATTEMPT_INTERVAL_MS = 1000;
const MAX_ATTEMPTS_PER_WINDOW = 10;
const MAX_TRACKED_CLIENTS = 1000;

// Insertion order is window-start order, so the oldest window is always first.
const paymentAttempts = new Map<
  string,
  { windowStart: number; lastAttempt: number; attempts: number }
>();

/**
 * Record an invoice request and report whether it may go ahead. Call it before
 * asking the wallet for an invoice, keyed by client IP.
 *
 * Allows one attempt per second and 10 per 30 minutes; rejected attempts do not
 * extend the window. State is per isolate, so this only backs up rateLimit().
 */
export function trackPaymentAttempt(clientKey: string): boolean {
  const now = Date.now();

  // Prune on access rather than on a timer: a module-level interval keeps test
  // processes open and does nothing useful on Workers.
  for (const [key, { windowStart }] of paymentAttempts) {
    if (now - windowStart < ATTEMPT_WINDOW_MS) break;
    paymentAttempts.delete(key);
  }

  const client = paymentAttempts.get(clientKey);
  if (client) {
    if (
      now - client.lastAttempt < MIN_ATTEMPT_INTERVAL_MS ||
      client.attempts >= MAX_ATTEMPTS_PER_WINDOW
    ) {
      return false;
    }
    client.attempts += 1;
    client.lastAttempt = now;
    return true;
  }

  if (paymentAttempts.size >= MAX_TRACKED_CLIENTS) {
    const oldest = paymentAttempts.keys().next().value;
    if (oldest !== undefined) paymentAttempts.delete(oldest);
  }
  paymentAttempts.set(clientKey, { windowStart: now, lastAttempt: now, attempts: 1 });
  return true;
}
