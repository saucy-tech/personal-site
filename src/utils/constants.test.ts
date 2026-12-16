import { about } from '@/data/about';
import { SITE_DESCRIPTION_HIRING } from '@/utils/constants';

describe('SITE_DESCRIPTION_HIRING', () => {
  // constants.ts cannot import projects.ts (it ships in the client header), so
  // the product names are typed out there and checked here.
  it('names every featured product', () => {
    for (const { name } of about.products) {
      expect(SITE_DESCRIPTION_HIRING).toContain(name);
    }
  });
});
