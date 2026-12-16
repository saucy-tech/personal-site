import fs from 'fs';
import path from 'path';

import sharp from 'sharp';

/** The parts of a hast node this plugin reads; @types/hast is not a direct dependency. */
interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

interface RehypeImageDimensionsOptions {
  /** Directory that root-relative image URLs resolve against. Defaults to `public`. */
  publicDir?: string;
}

const isElement = (node: HastNode, tagName: string) =>
  node.type === 'element' && node.tagName === tagName;

function collectImages(node: HastNode): HastNode[] {
  if (isElement(node, 'img')) return [node];
  return (node.children ?? []).flatMap(collectImages);
}

async function readDimensions(publicDir: string, src: string) {
  const pathname = decodeURIComponent(src.replace(/[?#].*$/, ''));
  try {
    // Pass bytes, not a path: sharp keeps files it opens locked on Windows.
    const file = fs.readFileSync(path.join(publicDir, pathname));
    const { autoOrient } = await sharp(file).metadata();
    return autoOrient;
  } catch (error) {
    throw new Error(`Cannot read the dimensions of image ${src}`, { cause: error });
  }
}

/**
 * Rehype plugin for build-time use: gives each `<img>` with a root-relative
 * `src` its intrinsic `width` and `height`, so the browser reserves the space
 * before the file arrives. An unreadable local file fails the build.
 *
 * Every image also gets `decoding="async"` and `loading="lazy"`, except that an
 * image in the document's first paragraph stays eager: it is usually above the
 * fold, and lazy loading would delay it. Attributes already set are kept.
 *
 * The transformer is async, so run the processor with `process`, not `processSync`.
 */
export default function rehypeImageDimensions({
  publicDir = path.join(process.cwd(), 'public'),
}: RehypeImageDimensionsOptions = {}) {
  return async (tree: HastNode): Promise<void> => {
    const firstParagraph = tree.children?.find((node) => isElement(node, 'p'));
    const leadImage = firstParagraph && collectImages(firstParagraph)[0];

    for (const image of collectImages(tree)) {
      const properties = (image.properties ??= {});
      const { src } = properties;

      const hasSize = properties.width !== undefined || properties.height !== undefined;
      if (!hasSize && typeof src === 'string' && /^\/(?!\/)/.test(src)) {
        const { width, height } = await readDimensions(publicDir, src);
        Object.assign(properties, { width, height });
      }
      properties.decoding ??= 'async';
      if (image !== leadImage) properties.loading ??= 'lazy';
    }
  };
}
