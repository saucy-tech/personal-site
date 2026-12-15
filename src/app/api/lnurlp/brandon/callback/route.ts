// LNURL-p callback endpoint: /api/lnurlp/brandon/callback
// This handles the second step of the LNURL-p flow, generating the invoice.

import { NextRequest, NextResponse } from 'next/server';
import { logApiEvent } from '@/utils/logger';
import {
  LNURL_CONFIG,
  LNURL_CORS_HEADERS,
  getLnurlDescriptionHash,
  lnurlPreflight,
  parseLnurlAmount,
} from '@/utils/lnurl-config';
import { nwcFailureEvent, withNWCClient } from '@/utils/nwc-client';
import {
  rateLimit,
  createRateLimitResponse,
  validators,
  logSecurityEvent,
  getClientIP,
  SECURITY_CONSTANTS,
} from '@/utils/security';

const ENDPOINT = '/api/lnurlp/brandon/callback';

export const OPTIONS = lnurlPreflight;

/** LUD-06 error body. Wallets show `reason` to the payer, so keep internals out of it. */
function lnurlError(reason: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json(
    { status: 'ERROR', reason },
    { status, headers: { ...LNURL_CORS_HEADERS, ...headers } }
  );
}

export async function GET(request: NextRequest) {
  try {
    // Apply rate limiting for LNURL callback
    const rateLimitResult = await rateLimit(
      request,
      SECURITY_CONSTANTS.RATE_LIMIT_INVOICE,
      SECURITY_CONSTANTS.RATE_LIMIT_WINDOW_MS,
      'lnurl-callback'
    );
    if (!rateLimitResult.allowed) {
      logSecurityEvent('rate_limit_exceeded', {
        endpoint: ENDPOINT,
        ip: getClientIP(request),
        userAgent: request.headers.get('user-agent') || 'unknown',
      });
      const { headers } = createRateLimitResponse(rateLimitResult.resetTime);
      return lnurlError('Too many requests. Please try again later.', 429, {
        'Retry-After': headers.get('Retry-After') ?? '60',
      });
    }

    const { searchParams } = new URL(request.url);
    const rawAmount = searchParams.get('amount');
    if (!rawAmount) {
      return lnurlError('Amount parameter is missing.', 400);
    }

    const amount = parseLnurlAmount(rawAmount);
    if (!amount.valid) {
      logSecurityEvent('invalid_input', {
        endpoint: ENDPOINT,
        reason: amount.error,
        ip: getClientIP(request),
      });
      return lnurlError(amount.error, 400);
    }

    const comment = validators.text(searchParams.get('comment'), LNURL_CONFIG.commentAllowed);
    if (!comment.valid) {
      return lnurlError(comment.error ?? 'Invalid comment.', 400);
    }

    const nwcUrl = process.env.NOSTR_WALLET_CONNECT_URL;
    if (!nwcUrl) {
      logApiEvent('error', ENDPOINT, 'nwc_url_missing', { status: 500 });
      return lnurlError('Service configuration error.', 500);
    }

    // An invoice carries either a description or a description_hash, and LUD-06
    // needs the hash. The LUD-12 comment travels in NIP-47 metadata instead.
    const descriptionHash = await getLnurlDescriptionHash();
    const result = await withNWCClient(nwcUrl, (client) =>
      client.makeInvoice({
        amount: amount.amountMsats,
        description_hash: descriptionHash,
        ...(comment.sanitized ? { metadata: { comment: comment.sanitized } } : {}),
      })
    );

    if (!result?.invoice) {
      logApiEvent('error', ENDPOINT, 'nwc_invalid_invoice', { status: 500 });
      return lnurlError('Unable to process payment request.', 500);
    }

    return NextResponse.json({ pr: result.invoice, routes: [] }, { headers: LNURL_CORS_HEADERS });
  } catch (error) {
    logApiEvent('error', ENDPOINT, nwcFailureEvent(error), { status: 500 });
    return lnurlError('Unable to process payment request.', 500);
  }
}
