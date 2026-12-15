import { NextRequest, NextResponse } from 'next/server';

import { logApiEvent } from '@/utils/logger';
import {
  createRateLimitResponse,
  getClientIP,
  getMediaType,
  logSecurityEvent,
  rateLimit,
  readBodyWithLimit,
  SECURITY_CONSTANTS,
} from '@/utils/security';

const ENDPOINT = '/api/csp-report';
const MAX_BODY_BYTES = 16_384;
const MAX_REPORTS_PER_REQUEST = 10;
const REPORT_MEDIA_TYPES = [
  'application/csp-report', // `report-uri`, what the CSP sends today
  'application/reports+json', // Reporting API (`report-to`)
  'application/json',
];

interface CspViolation {
  directive?: string;
  blockedUri?: string;
  documentPath?: string;
  disposition?: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

/**
 * What was blocked, without the path or query of the blocked request: the origin
 * for a network URL, the scheme for anything else (`data`, `chrome-extension`),
 * and CSP keywords (`inline`, `eval`) as they are.
 */
function describeBlockedUri(value: unknown): string | undefined {
  const blocked = asString(value);
  if (!blocked || /^[a-z-]{1,40}$/.test(blocked)) return blocked;
  try {
    const url = new URL(blocked);
    return /^(?:https?|wss?):$/.test(url.protocol)
      ? `${url.protocol}//${url.host}`
      : url.protocol.slice(0, -1);
  } catch {
    return undefined;
  }
}

function pathOf(value: unknown): string | undefined {
  try {
    return new URL(asString(value) ?? '').pathname;
  } catch {
    return undefined;
  }
}

/** `report-uri` payload: `{ "csp-report": { "effective-directive": … } }`. */
function fromLegacyReport(report: Record<string, unknown>): CspViolation {
  // Older browsers send only violated-directive, sometimes with its whole source list.
  const directive =
    asString(report['effective-directive']) ?? asString(report['violated-directive']);
  return {
    directive: directive?.split(' ')[0],
    blockedUri: describeBlockedUri(report['blocked-uri']),
    documentPath: pathOf(report['document-uri']),
    disposition: asString(report.disposition),
  };
}

/** Reporting API body: `{ type: 'csp-violation', body: { effectiveDirective: … } }`. */
function fromReportingApi(body: Record<string, unknown>): CspViolation {
  return {
    directive: asString(body.effectiveDirective),
    blockedUri: describeBlockedUri(body.blockedURL),
    documentPath: pathOf(body.documentURL),
    disposition: asString(body.disposition),
  };
}

function extractViolations(payload: unknown): CspViolation[] {
  return (Array.isArray(payload) ? payload : [payload])
    .map(asRecord)
    .flatMap((report) => {
      if (report['csp-report']) return [fromLegacyReport(asRecord(report['csp-report']))];
      if (report.type === 'csp-violation') return [fromReportingApi(asRecord(report.body))];
      return [];
    })
    .filter((violation) => violation.directive)
    .slice(0, MAX_REPORTS_PER_REQUEST);
}

/**
 * CSP violation reports, from `report-uri` or the Reporting API. Logs only the directive, the
 * blocked origin and the page path: reports also carry full URLs, referrers and script samples.
 *
 * Browsers ignore the response, so an unusable report still gets a 204; the log says why.
 */
export async function POST(request: NextRequest) {
  const rateLimitResult = await rateLimit(
    request,
    SECURITY_CONSTANTS.RATE_LIMIT_API,
    SECURITY_CONSTANTS.RATE_LIMIT_WINDOW_MS,
    'csp-report'
  );
  if (!rateLimitResult.allowed) {
    logSecurityEvent('rate_limit_exceeded', { endpoint: ENDPOINT, ip: getClientIP(request) });
    return createRateLimitResponse(rateLimitResult.resetTime, SECURITY_CONSTANTS.RATE_LIMIT_API);
  }

  const contentType = getMediaType(request);
  const ignore = (reason: string) => {
    logApiEvent('warn', ENDPOINT, 'csp_report_ignored', { reason, contentType });
    return new NextResponse(null, { status: 204 });
  };

  if (!REPORT_MEDIA_TYPES.includes(contentType)) return ignore('Unsupported content type');

  const body = await readBodyWithLimit(request, MAX_BODY_BYTES);
  if (body === null) return ignore('Report too large');

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return ignore('Invalid JSON');
  }

  const violations = extractViolations(payload);
  if (violations.length === 0) return ignore('No CSP violation in payload');

  for (const violation of violations) {
    logApiEvent('warn', ENDPOINT, 'csp_violation_report', { contentType, ...violation });
  }
  return new NextResponse(null, { status: 204 });
}
