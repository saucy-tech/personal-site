import { NextRequest, NextResponse } from 'next/server';
import {
  rateLimit,
  createRateLimitResponse,
  createSecureErrorResponse,
  getClientIP,
  logSecurityEvent,
  SECURITY_CONSTANTS,
} from '@/utils/security';
import { logApiEvent } from '@/utils/logger';

const ENDPOINT = '/api/btcusd';
const CACHE_DURATION_MS = 60 * 1000; // 1 minute in-process (CDN cache headers still apply)
const MAX_STALE_MS = 30 * 60 * 1000; // matches stale-if-error below
const UPSTREAM_TIMEOUT_MS = 4_000; // per source, including reading the body
const EDGE_CACHE_CONTROL =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=600, stale-if-error=1800';
// Short, so a stale price is replaced soon after the upstream recovers.
const STALE_CACHE_CONTROL = 'public, max-age=15, s-maxage=15';

interface PriceSource {
  /** Prefix of the log events for this source, e.g. `coinbase_timeout`. */
  name: string;
  url: string;
  readPrice: (data: unknown) => unknown;
}

// Tried in order. CoinGecko is not an option: its WAF blocks fetches from Cloudflare Workers.
const PRICE_SOURCES: PriceSource[] = [
  {
    name: 'coinbase',
    url: 'https://api.coinbase.com/v2/prices/BTC-USD/spot',
    readPrice: (data) => (data as { data?: { amount?: unknown } } | null)?.data?.amount,
  },
  {
    name: 'kraken',
    url: 'https://api.kraken.com/0/public/Ticker?pair=XBTUSD',
    // `c` is the last trade: [price, lot volume].
    readPrice: (data) =>
      (data as { result?: { XXBTZUSD?: { c?: unknown[] } } } | null)?.result?.XXBTZUSD?.c?.[0],
  },
];

type FailureKind = 'timeout' | 'error_response' | 'invalid_payload' | 'request_failed';
type PriceResult = { usd: number } | { failure: FailureKind };

const FAILURE_RESPONSES: Record<FailureKind, [message: string, status: number]> = {
  timeout: ['Price data request timeout', 504],
  error_response: ['Failed to fetch price data', 502],
  invalid_payload: ['Failed to parse price data', 502],
  request_failed: ['Failed to fetch price data', 502],
};

let cachedPrice: { usd: number; fetchedAt: number } | null = null;
let inFlight: { result: Promise<PriceResult>; deadline: number } | null = null;

async function fetchFromSource(source: PriceSource): Promise<PriceResult> {
  const fail = (failure: FailureKind, details?: { status?: number; errorName?: string }) => {
    logApiEvent('error', ENDPOINT, `${source.name}_${failure}`, details);
    return { failure };
  };

  try {
    const response = await fetch(source.url, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { 'User-Agent': 'Personal-Site/1.0' },
    });
    if (!response.ok) return fail('error_response', { status: response.status });

    const usd = Number.parseFloat(String(source.readPrice(await response.json())));
    return Number.isFinite(usd) && usd > 0 ? { usd } : fail('invalid_payload');
  } catch (error) {
    // Not `instanceof Error`: a timeout rejects with a DOMException.
    const errorName = (error as { name?: string } | null)?.name ?? 'unknown';
    return errorName === 'TimeoutError' ? fail('timeout') : fail('request_failed', { errorName });
  }
}

/** Try each source in turn, reporting the primary's failure if none has a price. */
async function fetchPrice(): Promise<PriceResult> {
  let firstFailure: PriceResult | undefined;
  for (const source of PRICE_SOURCES) {
    const result = await fetchFromSource(source);
    if ('usd' in result) {
      cachedPrice = { usd: result.usd, fetchedAt: Date.now() };
      return result;
    }
    firstFailure ??= result;
  }
  return firstFailure ?? { failure: 'request_failed' };
}

/**
 * Share one upstream lookup between the requests that arrive while it runs.
 *
 * The deadline matters on Workers: a fetch belongs to the request that started
 * it, so if that visitor disconnects the shared promise may never settle.
 * Everyone else stops waiting at the deadline, and the next request starts over.
 */
async function refreshPrice(): Promise<PriceResult> {
  const now = Date.now();
  if (!inFlight || inFlight.deadline <= now) {
    const lookup = {
      result: fetchPrice(),
      deadline: now + PRICE_SOURCES.length * UPSTREAM_TIMEOUT_MS + 500,
    };
    inFlight = lookup;
    const result = await lookup.result;
    if (inFlight === lookup) inFlight = null;
    return result;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<PriceResult>((resolve) => {
    timer = setTimeout(() => resolve({ failure: 'timeout' }), inFlight!.deadline - now);
  });
  try {
    return await Promise.race([inFlight.result, expired]);
  } finally {
    clearTimeout(timer);
  }
}

function priceResponse(usd: number, cacheStatus: 'HIT' | 'MISS' | 'STALE') {
  return NextResponse.json(
    { usd },
    {
      status: 200,
      headers: {
        'X-Cache-Status': cacheStatus,
        'Cache-Control': cacheStatus === 'STALE' ? STALE_CACHE_CONTROL : EDGE_CACHE_CONTROL,
      },
    }
  );
}

export async function GET(request: NextRequest) {
  try {
    // Apply rate limiting for BTC price requests
    const rateLimitResult = await rateLimit(
      request,
      SECURITY_CONSTANTS.RATE_LIMIT_API,
      SECURITY_CONSTANTS.RATE_LIMIT_WINDOW_MS,
      'btcusd'
    );
    if (!rateLimitResult.allowed) {
      logSecurityEvent('rate_limit_exceeded', { endpoint: ENDPOINT, ip: getClientIP(request) });
      return createRateLimitResponse(rateLimitResult.resetTime, SECURITY_CONSTANTS.RATE_LIMIT_API);
    }

    if (cachedPrice && Date.now() - cachedPrice.fetchedAt < CACHE_DURATION_MS) {
      return priceResponse(cachedPrice.usd, 'HIT');
    }

    const result = await refreshPrice();
    if ('usd' in result) {
      return priceResponse(result.usd, 'MISS');
    }

    if (cachedPrice && Date.now() - cachedPrice.fetchedAt < MAX_STALE_MS) {
      logApiEvent('warn', ENDPOINT, 'btcusd_served_stale');
      return priceResponse(cachedPrice.usd, 'STALE');
    }

    return createSecureErrorResponse(...FAILURE_RESPONSES[result.failure]);
  } catch (err) {
    logApiEvent('error', ENDPOINT, 'btcusd_unhandled_error', {
      errorName: err instanceof Error ? err.name : 'unknown',
    });
    return createSecureErrorResponse('Service temporarily unavailable', 500);
  }
}
