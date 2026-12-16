import fs from 'fs';
import path from 'path';

import { commands, searchCommands } from './commands';

const labels = (query: string) =>
  searchCommands(query).flatMap(({ commands: matches }) => matches.map(({ label }) => label));

describe('searchCommands', () => {
  it('lists only pages and theme switches before a query', () => {
    expect(searchCommands('  ').map(({ group }) => group)).toEqual(['Pages', 'Theme']);
  });

  it.each([
    ['resume', 'Résumé'],
    ['HUBBLE', 'Hubble'],
    ['t3', 'T3 Code'],
    ['veil tore', 'The Veil Tore From the Top'],
    ['tore veil', 'The Veil Tore From the Top'],
    ['green', 'Green palette'],
  ])('puts the best match for "%s" first', (query, label) => {
    expect(labels(query)[0]).toBe(label);
  });

  it('matches keywords below labels', () => {
    expect(labels('appearance')).toEqual(['Light mode', 'Dark mode']);
  });

  it('caps long groups and returns nothing for no match', () => {
    const posts = searchCommands('the').find(({ group }) => group === 'Posts');
    expect(posts?.commands).toHaveLength(8);
    expect(searchCommands('zzzz')).toEqual([]);
  });
});

describe('commands', () => {
  it('has unique ids and link targets', () => {
    const ids = commands.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    const hrefs = commands.flatMap((command) => ('href' in command ? [command.href] : []));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('never pulls the generated post bodies into the client bundle', () => {
    for (const file of ['commands.ts', 'CommandPaletteDialog.tsx', 'index.tsx']) {
      expect(fs.readFileSync(path.join(__dirname, file), 'utf8')).not.toMatch(/@\/utils\/posts/);
    }
  });
});
