import { NextRequest, NextResponse } from 'next/server';

import { getSiteUrl } from '@/utils/constants';
import { logApiEvent } from '@/utils/logger';
import {
  createRateLimitResponse,
  getClientIP,
  getMediaType,
  logSecurityEvent,
  parseHttpUrl,
  rateLimit,
  readBodyWithLimit,
  SECURITY_CONSTANTS,
} from '@/utils/security';

const ENDPOINT = '/api/webmention';
const MAX_BODY_BYTES = 16_384;
const MAX_URL_LENGTH = 2_048;

/** Host (with any non-default port), treating `www.` and the apex as one site. */
function siteHost(url: URL): string {
  return url.host.replace(/^www\./, '');
}

function isOurUrl(url: URL): boolean {
  return siteHost(url) === siteHost(new URL(getSiteUrl()));
}

/** True when both URLs name one document, whatever the scheme, `www.` or fragment. */
function isSamePage(a: URL, b: URL): boolean {
  return siteHost(a) === siteHost(b) && a.pathname === b.pathname && a.search === b.search;
}

/** Pull the two parameters out of the body; null when the body cannot be parsed. */
function parseMention(
  mediaType: string,
  body: string
): { source?: unknown; target?: unknown } | null {
  if (mediaType === 'application/x-www-form-urlencoded') {
    return Object.fromEntries(new URLSearchParams(body));
  }
  try {
    return JSON.parse(body) as { source?: unknown; target?: unknown } | null;
  } catch {
    return null;
  }
}

/**
 * Minimal Webmention receiver: validates the pair of URLs (§3.2.1) and logs the mention for
 * later integration. It does not fetch the source or persist anything.
 * @see https://www.w3.org/TR/webmention/#request-verification
 */
export async function POST(request: NextRequest) {
  const rateLimitResult = await rateLimit(
    request,
    SECURITY_CONSTANTS.RATE_LIMIT_API,
    SECURITY_CONSTANTS.RATE_LIMIT_WINDOW_MS,
    'webmention'
  );
  if (!rateLimitResult.allowed) {
    logSecurityEvent('rate_limit_exceeded', { endpoint: ENDPOINT, ip: getClientIP(request) });
    return createRateLimitResponse(rateLimitResult.resetTime, SECURITY_CONSTANTS.RATE_LIMIT_API);
  }

  const reject = (error: string, status = 400) => {
    logSecurityEvent('invalid_input', { endpoint: ENDPOINT, reason: error });
    return NextResponse.json({ error }, { status });
  };

  const mediaType = getMediaType(request);
  if (mediaType !== 'application/x-www-form-urlencoded' && mediaType !== 'application/json') {
    return reject('Unsupported content type', 415);
  }

  const body = await readBodyWithLimit(request, MAX_BODY_BYTES);
  if (body === null) {
    return reject('Request too large', 413);
  }

  const { source, target } = parseMention(mediaType, body) ?? {};
  if (typeof source !== 'string' || typeof target !== 'string' || !source || !target) {
    return reject('source and target are required');
  }

  const sourceUrl = source.length <= MAX_URL_LENGTH ? parseHttpUrl(source) : null;
  if (!sourceUrl) {
    return reject('source must be a valid http(s) URL');
  }

  const targetUrl = target.length <= MAX_URL_LENGTH ? parseHttpUrl(target) : null;
  if (!targetUrl || !isOurUrl(targetUrl)) {
    return reject('target must be on this site');
  }

  if (isSamePage(sourceUrl, targetUrl)) {
    return reject('source and target must be different URLs');
  }

  logApiEvent('info', ENDPOINT, 'webmention_received', {
    sourceHost: sourceUrl.host,
    sourcePath: sourceUrl.pathname,
    targetPath: targetUrl.pathname,
  });
  return NextResponse.json({ status: 'accepted' }, { status: 202 });
}
