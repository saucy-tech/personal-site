import { NextRequest, NextResponse } from 'next/server';
import {
  rateLimit,
  createRateLimitResponse,
  createSecureErrorResponse,
  validators,
  parseJsonBody,
  logSecurityEvent,
  getClientIP,
  SECURITY_CONSTANTS,
} from '@/utils/security';
import { logApiEvent } from '@/utils/logger';
import { trackPaymentAttempt } from '@/utils/lnurl-config';
import { nwcFailureEvent, withNWCClient } from '@/utils/nwc-client';

const ENDPOINT = '/api/invoice';

export async function POST(request: NextRequest) {
  try {
    // Apply rate limiting - stricter for invoice creation
    const rateLimitResult = await rateLimit(
      request,
      SECURITY_CONSTANTS.RATE_LIMIT_INVOICE,
      SECURITY_CONSTANTS.RATE_LIMIT_WINDOW_MS,
      'invoice'
    );
    if (!rateLimitResult.allowed) {
      logSecurityEvent('rate_limit_exceeded', {
        endpoint: ENDPOINT,
        ip: getClientIP(request),
        userAgent: request.headers.get('user-agent') || 'unknown',
      });
      return createRateLimitResponse(rateLimitResult.resetTime);
    }

    const bodyResult = await parseJsonBody<{
      amount?: unknown;
      memo?: unknown;
    }>(request);
    if (!bodyResult.valid) {
      return createSecureErrorResponse(
        bodyResult.error?.includes('too large') ? 'Request too large' : 'Invalid request body',
        bodyResult.error?.includes('too large') ? 413 : 400
      );
    }

    const { amount, memo } = bodyResult.data ?? {};

    // Validate amount using security utilities
    const amountValidation = validators.lightningAmount(amount, 'sats');
    if (!amountValidation.valid) {
      logSecurityEvent('invalid_input', {
        endpoint: ENDPOINT,
        reason: amountValidation.error,
        ip: getClientIP(request),
      });
      return createSecureErrorResponse(amountValidation.error, 400);
    }

    // Validate memo
    const memoValidation = validators.text(memo, SECURITY_CONSTANTS.MAX_MEMO_LENGTH);
    if (!memoValidation.valid) {
      return createSecureErrorResponse(memoValidation.error, 400);
    }

    const nwcUrl = process.env.NOSTR_WALLET_CONNECT_URL;
    if (!nwcUrl) {
      logApiEvent('error', ENDPOINT, 'nwc_url_missing', { status: 503 });
      return createSecureErrorResponse('Service temporarily unavailable', 503);
    }

    // Must run before makeInvoice: a rejected request may not create a wallet invoice.
    const clientIP = getClientIP(request);
    if (!trackPaymentAttempt(clientIP)) {
      logSecurityEvent('suspicious_request', {
        endpoint: ENDPOINT,
        reason: 'Rapid payment attempts detected',
        ip: clientIP,
      });
      return createSecureErrorResponse('Too many rapid attempts', 429);
    }

    try {
      const result = await withNWCClient(nwcUrl, (client) =>
        client.makeInvoice({
          amount: amountValidation.sanitized! * 1000,
          description: memoValidation.sanitized || 'Lightning Tip Jar',
        })
      );

      if (!result?.invoice || !result.payment_hash) {
        logApiEvent('error', ENDPOINT, 'nwc_invalid_invoice', { status: 503 });
        return createSecureErrorResponse('Unable to process payment request', 503);
      }

      return NextResponse.json({
        paymentRequest: result.invoice,
        paymentHash: result.payment_hash,
      });
    } catch (error) {
      logApiEvent('error', ENDPOINT, nwcFailureEvent(error), { status: 503 });
      return createSecureErrorResponse('Unable to process payment request', 503);
    }
  } catch {
    logApiEvent('error', ENDPOINT, 'invoice_unhandled_error', { status: 500 });
    return createSecureErrorResponse('Failed to create invoice', 500);
  }
}

export async function GET(request: NextRequest) {
  try {
    // Apply rate limiting for payment status checks
    const rateLimitResult = await rateLimit(
      request,
      SECURITY_CONSTANTS.RATE_LIMIT_API,
      SECURITY_CONSTANTS.RATE_LIMIT_WINDOW_MS,
      'invoice-status'
    );
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetTime);
    }

    const { searchParams } = new URL(request.url);
    const paymentHash = searchParams.get('paymentHash');

    if (!paymentHash) {
      return createSecureErrorResponse('Payment hash is required', 400);
    }

    // Validate payment hash format
    const hashValidation = validators.paymentHash(paymentHash);
    if (!hashValidation.valid) {
      logSecurityEvent('invalid_input', {
        endpoint: ENDPOINT,
        reason: hashValidation.error,
        ip: getClientIP(request),
      });
      return createSecureErrorResponse('Invalid payment hash format', 400);
    }

    const nwcUrl = process.env.NOSTR_WALLET_CONNECT_URL;
    if (!nwcUrl) {
      logApiEvent('error', ENDPOINT, 'nwc_url_missing', { status: 503 });
      return createSecureErrorResponse('Service temporarily unavailable', 503);
    }

    try {
      const status = await withNWCClient(nwcUrl, (client) =>
        client.lookupInvoice({ payment_hash: hashValidation.sanitized })
      );
      // invoice is settled if settled_at timestamp is present
      const paid = Boolean(status.settled_at);
      const preimage = status.preimage || null;
      return NextResponse.json({ paid, preimage });
    } catch (error) {
      logApiEvent('error', ENDPOINT, nwcFailureEvent(error));

      // For payment status checks, we return a "not paid" status rather than an error
      // This allows the UI to continue polling without showing an error
      return NextResponse.json({
        paid: false,
        error: 'Unable to verify payment status. Will try again.',
      });
    }
  } catch {
    logApiEvent('error', ENDPOINT, 'invoice_status_unhandled_error');
    return NextResponse.json(
      { paid: false },
      { status: 200 } // Return 200 to avoid breaking the polling loop
    );
  }
}
