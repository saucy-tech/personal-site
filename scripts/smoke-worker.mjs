// Exercise the built Cloudflare Worker, not `next start`: adapter startup
// failures (such as a missing preview-props manifest) only happen at runtime.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const base = 'http://127.0.0.1:8787';
// Absolute share-card URLs come from the build's site URL (CI builds with
// NEXT_PUBLIC_APP_URL=https://example.com); mirror getSiteUrl() in src/utils/constants.ts.
const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://saucy.tech')
  .trim()
  .replace(/\/+$/, '');
// Run the CLIs through Node: Windows cannot spawn pnpm's .cmd shim without a shell.
const openNextCli = 'node_modules/@opennextjs/cloudflare/dist/cli/index.js';
const wranglerCli = 'node_modules/wrangler/bin/wrangler.js';
const isWindows = process.platform === 'win32';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
// Match OpenNext preview/upload preparation before exercising the slimmed OG bundle.
execFileSync(process.execPath, [openNextCli, 'populateCache', 'local'], {
  stdio: 'inherit',
  env,
});
const child = spawn(
  process.execPath,
  [wranglerCli, 'dev', '--local', '--ip', '127.0.0.1', '--port', '8787'],
  {
    stdio: 'inherit',
    // Makes the child a process-group leader so teardown can signal the whole
    // group. Windows has no groups (it would open a console); see stopWorker.
    detached: !isWindows,
    env,
  }
);
let startupError;
child.on('error', (error) => {
  startupError = error;
});

// Stop Wrangler and the workerd processes it started.
function stopWorker() {
  if (!child.pid) return;
  if (isWindows) {
    const killed = spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
    // 128: the process has already exited.
    if (killed.error || ![0, 128].includes(killed.status)) {
      throw killed.error ?? new Error(`taskkill failed: ${killed.stderr}`);
    }
    return;
  }
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

try {
  const deadline = Date.now() + 120_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (startupError) throw startupError;
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error('Worker preview exited before becoming ready');
    }
    try {
      // Any HTTP response means the listener is ready. Do not retry 500s.
      await fetch(base, { signal: AbortSignal.timeout(2_000) });
      ready = true;
      break;
    } catch {
      await delay(500);
    }
  }
  assert.ok(ready, 'Worker preview did not start within 120 seconds');
  for (const [path, status, content] of [
    ['/', 200, 'Brandon'],
    ['/portfolio', 200, 'Portfolio'],
    ['/about', 200, 'About'],
    ['/notes', 200, 'Notes'],
    ['/blog', 200, 'Articles'],
    ['/blog/2025-06-24-psalm-1-tale-of-two-ways', 200, 'The Tale of Two Ways'],
    ['/resume', 200, 'Résumé'],
    ['/bitcoin', 200, 'Why I save in Bitcoin'],
    ['/support', 200, 'Support Me'],
    ['/privacy', 200, 'Privacy'],
    ['/oura-health', 200, 'Sunday Health Review'],
    ['/robots.txt', 200, 'Sitemap:'],
    ['/rss.xml', 200, '<rss'],
    ['/sitemap.xml', 200, '<urlset'],
    ['/api/subscribe', 405, null],
    ['/__worker_smoke_missing__', 404, null],
  ]) {
    const response = await fetch(`${base}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    });
    const body = await response.text();
    assert.equal(response.status, status, `${path}: ${body.slice(0, 300)}`);
    if (content) assert.ok(body.includes(content), `${path}: expected ${content}`);
    console.log(`Worker smoke: GET ${path} -> ${response.status}`);
  }
  // The production policy must reach pages and API responses alike.
  for (const path of ['/', '/api/subscribe']) {
    const { headers } = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(15_000) });
    for (const [name, expected] of [
      ['strict-transport-security', /max-age=\d{8,}/],
      ['x-frame-options', /^DENY$/],
      ['x-content-type-options', /^nosniff$/],
      ['referrer-policy', /^strict-origin-when-cross-origin$/],
      ['permissions-policy', /camera=\(\)/],
      ['content-security-policy', /script-src 'self' 'nonce-[^']+'/],
      ['content-security-policy', /upgrade-insecure-requests/],
    ]) {
      assert.match(headers.get(name) ?? '', expected, `${path}: ${name}`);
    }
    const csp = headers.get('content-security-policy');
    assert.ok(!csp.includes("'unsafe-eval'"), `${path}: CSP allows 'unsafe-eval'`);
    // TODO: both already hold as of #390. Enable once the in-progress middleware and
    // CSP work (src/middleware.ts, src/utils/security.ts) has merged.
    // assert.equal(headers.get('x-nonce'), null, `${path}: nonce is exposed in a header`);
    // assert.doesNotMatch(csp, /google|gstatic/, `${path}: CSP still allows Google origins`);
    console.log(`Worker smoke: GET ${path} -> security headers present`);
  }
  // Every permanent redirect in next.config.js. Listed here, not imported, so
  // dropping one from the config fails this check.
  for (const [path, destination] of [
    ['/field-notes', '/notes'],
    ['/field-notes/opengraph-image', '/notes/opengraph-image'],
    ['/notebook', '/notes'],
    ['/state-of-ai', '/notes'],
    ['/projects', '/portfolio'],
    [
      '/blog/2026-05-19-mercy-while-the-nails-held',
      'https://morningportion.com/posts/2026-05-18-mercy-while-the-nails-held',
    ],
    [
      '/blog/2026-03-02-the-man-who-came-at-night',
      'https://morningportion.com/posts/2026-03-02-the-man-who-came-at-night',
    ],
    [
      '/blog/2026-05-22-the-blood-cleanseth-now',
      'https://morningportion.com/posts/2026-05-22-the-blood-cleanseth-now',
    ],
    [
      '/blog/2026-05-22-the-blood-cleanseth-now/opengraph-image',
      'https://morningportion.com/posts/2026-05-22-the-blood-cleanseth-now/opengraph-image',
    ],
    ['/daily-word', 'https://morningportion.com/archive'],
    ['/blog/category/faith', '/blog'],
    ['/blog/tag/grace', '/blog'],
    ['/blog/series', '/blog'],
    ['/blog/series/easter', '/blog'],
    ['/blog/archive/2026/05', '/blog'],
  ]) {
    const response = await fetch(`${base}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    });
    assert.equal(response.status, 308, path);
    const location = new URL(response.headers.get('location') ?? '', base);
    assert.equal(location.href, new URL(destination, base).href, path);
    console.log(`Worker smoke: GET ${path} -> 308 ${destination}`);
  }
  // Lightning wallets resolve brandon@saucy.tech through this document.
  {
    const path = '/.well-known/lnurlp/brandon';
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(15_000) });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/, path);
    const body = await response.json();
    assert.equal(body.tag, 'payRequest', path);
    assert.ok(body.callback, `${path}: missing callback`);
    console.log(`Worker smoke: GET ${path} -> 200 JSON`);
  }
  // Share-card tags: a page-level `openGraph` replaces the layout's, so check
  // the pages that rely on the site-wide default still emit a full set.
  for (const path of ['/', '/blog', '/links']) {
    const html = await (
      await fetch(`${base}${path}`, { signal: AbortSignal.timeout(15_000) })
    ).text();
    for (const tag of [
      `property="og:image" content="${siteUrl}/opengraph-image"`,
      'property="og:image:width" content="1200"',
      'property="og:image:height" content="630"',
      'property="og:image:alt"',
      'property="og:type" content="website"',
      'property="og:site_name"',
      'property="og:locale" content="en_US"',
      'name="twitter:card" content="summary_large_image"',
      `name="twitter:image" content="${siteUrl}/opengraph-image"`,
    ]) {
      assert.ok(html.includes(tag), `${path}: missing ${tag}`);
    }
    console.log(`Worker smoke: GET ${path} -> share-card tags present`);
  }
  for (const [path, contentType] of [
    ['/headshot.jpeg', 'image/jpeg'],
    ['/images/products/morning-portion.webp', 'image/webp'],
    ['/opengraph-image', 'image/png'],
    ['/portfolio/opengraph-image', 'image/png'],
    ['/notes/opengraph-image', 'image/png'],
    ['/blog/2025-06-24-psalm-1-tale-of-two-ways/opengraph-image', 'image/png'],
  ]) {
    const response = await fetch(`${base}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    });
    assert.equal(response.status, 200, path);
    assert.ok(response.headers.get('content-type')?.includes(contentType), path);
    const body = new Uint8Array(await response.arrayBuffer());
    assert.ok(body.length > 1_000, `${path}: image is missing or truncated`);
    console.log(`Worker smoke: GET ${path} -> 200 (${body.length} bytes)`);
  }
  // Every image width the homepage offers must be a real, pre-sized file with a
  // content hash in its name, cached as immutable. /_next/image cannot resize here.
  const home = await (await fetch(base, { signal: AbortSignal.timeout(15_000) })).text();
  assert.ok(!home.includes('/_next/image'), '/: still references /_next/image');
  const variants = [...new Set(home.match(/\/optimized\/[\w.-]+\.webp/g))];
  assert.ok(variants.length >= 6, `/: expected pre-sized image variants, found ${variants.length}`);
  for (const path of variants) {
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(15_000) });
    assert.equal(response.status, 200, path);
    assert.ok(response.headers.get('content-type')?.includes('image/webp'), path);
    assert.match(response.headers.get('cache-control') ?? '', /immutable/, path);
    const body = new Uint8Array(await response.arrayBuffer());
    assert.ok(body.length > 1_000, `${path}: image is missing or truncated`);
    console.log(`Worker smoke: GET ${path} -> 200 (${body.length} bytes, immutable)`);
  }
  // Unversioned URLs keep a short cache so a replaced file is picked up.
  for (const path of ['/headshot.jpeg', '/favicon.ico']) {
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(15_000) });
    const cacheControl = response.headers.get('cache-control') ?? '';
    assert.match(cacheControl, /max-age=86400/, path);
    assert.doesNotMatch(cacheControl, /immutable/, path);
    console.log(`Worker smoke: GET ${path} -> ${cacheControl}`);
  }
} finally {
  // Runs when an assertion fails too.
  stopWorker();
}
