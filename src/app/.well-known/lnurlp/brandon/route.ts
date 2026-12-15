import { NextResponse } from 'next/server';
import { SITE_URL } from '@/utils/constants';
import { LNURL_CONFIG, LNURL_CORS_HEADERS, lnurlPreflight } from '@/utils/lnurl-config';

export const OPTIONS = lnurlPreflight;

export async function GET() {
  const username = 'brandon';

  const responseData = {
    callback: `${SITE_URL}/api/lnurlp/${username}/callback`,
    maxSendable: LNURL_CONFIG.maxSendable,
    minSendable: LNURL_CONFIG.minSendable,
    metadata: LNURL_CONFIG.metadata,
    tag: LNURL_CONFIG.tag,
    commentAllowed: LNURL_CONFIG.commentAllowed,
  };

  return NextResponse.json(responseData, { headers: LNURL_CORS_HEADERS });
}
