/** @jest-environment node */
import fs from 'fs';
import os from 'os';
import path from 'path';

import sharp from 'sharp';

import rehypeImageDimensions from './rehype-image-dimensions';

const element = (tagName: string, properties = {}, children: object[] = []) => ({
  type: 'element',
  tagName,
  properties: properties as Record<string, unknown>,
  children: children as never[],
});
const text = (value: string) => ({ type: 'text', value });
const root = (...children: ReturnType<typeof element>[]) => ({ type: 'root', children });

describe('rehypeImageDimensions', () => {
  let publicDir: string;
  const run = (tree: ReturnType<typeof root>) => rehypeImageDimensions({ publicDir })(tree);

  beforeAll(async () => {
    publicDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rehype-image-'));
    const image = sharp({ create: { width: 30, height: 20, channels: 3, background: 'red' } });
    await image.clone().webp().toFile(path.join(publicDir, 'a b.webp'));
    await image.clone().png().toFile(path.join(publicDir, 'a.png'));
    // Orientation 6: stored 30x20, displayed 20x30.
    await image
      .clone()
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toFile(path.join(publicDir, 'rotated.jpg'));
  });

  afterAll(() => fs.rmSync(publicDir, { recursive: true, force: true }));

  it.each([
    ['/a.png', 30, 20],
    ['/a.png?v=2#top', 30, 20],
    ['/a%20b.webp', 30, 20],
    ['/rotated.jpg', 20, 30],
  ])('adds the displayed size of %s', async (src, width, height) => {
    const img = element('img', { src });
    await run(root(element('p', {}, [text('Intro')]), element('p', {}, [img])));
    expect(img.properties).toEqual({ src, width, height, decoding: 'async', loading: 'lazy' });
  });

  it('keeps only the first image of the first paragraph eager', async () => {
    const [lead, second, later] = [1, 2, 3].map(() => element('img', { src: '/a.png' }));
    await run(
      root(
        element('h1', {}, [text('Title')]),
        element('p', {}, [lead!, second!]),
        element('p', {}, [element('a', {}, [later!])])
      )
    );
    expect(lead!.properties).toEqual({ src: '/a.png', width: 30, height: 20, decoding: 'async' });
    expect(second!.properties.loading).toBe('lazy');
    expect(later!.properties.loading).toBe('lazy');
  });

  it('keeps attributes that are already set', async () => {
    const properties = { src: '/a.png', width: 10, loading: 'eager', decoding: 'sync' };
    const img = element('img', { ...properties });
    await run(root(element('div', {}, [img])));
    expect(img.properties).toEqual(properties);
  });

  it.each(['https://example.com/a.png', '//example.com/a.png'])(
    'does not look up a size for %s',
    async (src) => {
      const img = element('img', { src });
      await run(root(element('div', {}, [img])));
      expect(img.properties).toEqual({ src, decoding: 'async', loading: 'lazy' });
    }
  );

  it('fails on a missing local image', async () => {
    await expect(run(root(element('img', { src: '/missing.png' })))).rejects.toThrow(
      'Cannot read the dimensions of image /missing.png'
    );
  });
});
