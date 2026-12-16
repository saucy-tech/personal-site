import { postsIndex } from '@/data/posts-index';
import { getAllPostsMeta } from '@/utils/posts';

describe('postsIndex', () => {
  it('lists every published post, newest first', () => {
    expect(postsIndex).toEqual(getAllPostsMeta().map(({ slug, title }) => ({ slug, title })));
  });
});
