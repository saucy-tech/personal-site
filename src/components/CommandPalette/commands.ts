import { getFooterNavItems } from '@/config/site-nav';
import { fieldNotesSections } from '@/data/field-notes';
import { postsIndex } from '@/data/posts-index';
import { projects } from '@/data/projects';
import { fieldNoteAnchor } from '@/utils/field-note-anchor';
import { applyAppearance, applyTheme } from '@/utils/theme';

export type CommandGroup = 'Pages' | 'Projects' | 'Notes' | 'Posts' | 'Theme';

export type Command = {
  id: string;
  group: CommandGroup;
  label: string;
  /** Extra words that match but rank below the label. */
  keywords?: string;
} & ({ href: string } | { run: () => void; isCurrent: () => boolean });

const root = () => document.documentElement;

export const commands: Command[] = [
  ...[{ href: '/', label: 'Home' }, ...getFooterNavItems(), { href: '/blog', label: 'Blog' }].map(
    ({ href, label }): Command => ({ id: `page:${href}`, group: 'Pages', label, href })
  ),
  {
    id: 'theme:light',
    group: 'Theme',
    label: 'Light mode',
    keywords: 'theme appearance',
    run: () => applyAppearance('light'),
    isCurrent: () => root().getAttribute('data-appearance') === 'light',
  },
  {
    id: 'theme:dark',
    group: 'Theme',
    label: 'Dark mode',
    keywords: 'theme appearance',
    run: () => applyAppearance('dark'),
    isCurrent: () => root().getAttribute('data-appearance') !== 'light',
  },
  {
    id: 'theme:orange',
    group: 'Theme',
    label: 'Orange palette',
    keywords: 'theme color',
    run: () => applyTheme('orange'),
    isCurrent: () => root().getAttribute('data-theme') !== 'green',
  },
  {
    id: 'theme:green',
    group: 'Theme',
    label: 'Green palette',
    keywords: 'theme color',
    run: () => applyTheme('green'),
    isCurrent: () => root().getAttribute('data-theme') === 'green',
  },
  ...projects.map((project): Command => ({
    id: `project:${project.id}`,
    group: 'Projects',
    label: project.title,
    keywords: project.tags.join(' '),
    href: `/portfolio#${project.id}`,
  })),
  ...fieldNotesSections.flatMap((section) =>
    section.items.map((item): Command => ({
      id: `note:${item.title}`,
      group: 'Notes',
      label: item.title,
      keywords: [section.title, ...(item.tags ?? [])].join(' '),
      href: `/notes#${fieldNoteAnchor(item.title)}`,
    }))
  ),
  ...postsIndex.map(({ slug, title }): Command => ({
    id: `post:${slug}`,
    group: 'Posts',
    label: title,
    href: `/blog/${slug}`,
  })),
];

/** Groups listed before anything is typed; the rest are too long to browse here. */
const BROWSE_GROUPS: CommandGroup[] = ['Pages', 'Theme'];
const MAX_PER_GROUP = 8;

/** Lowercase, without accents, so "resume" finds "Résumé". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Lower is better; null means no match. */
function rank(command: Command, query: string): number | null {
  const label = normalize(command.label);
  const haystack = `${label} ${normalize(command.keywords ?? '')}`;
  if (!query.split(/\s+/).every((word) => haystack.includes(word))) return null;
  if (label === query) return 0;
  if (label.startsWith(query)) return 1;
  if (label.includes(` ${query}`)) return 2;
  if (label.includes(query)) return 3;
  return 4;
}

export type CommandResults = { group: CommandGroup; commands: Command[] }[];

/** Matching commands by group, with the group holding the best match first. */
export function searchCommands(rawQuery: string): CommandResults {
  const query = normalize(rawQuery).trim();
  const groups = new Map<CommandGroup, { command: Command; score: number }[]>();

  for (const command of commands) {
    const score = query ? rank(command, query) : BROWSE_GROUPS.includes(command.group) ? 0 : null;
    if (score === null) continue;
    const matches = groups.get(command.group) ?? [];
    matches.push({ command, score });
    groups.set(command.group, matches);
  }

  // Array sort is stable, so ties keep the order of `commands`.
  return [...groups]
    .map(([group, matches]) => ({ group, matches: matches.sort((a, b) => a.score - b.score) }))
    .sort((a, b) => a.matches[0]!.score - b.matches[0]!.score)
    .map(({ group, matches }) => ({
      group,
      commands: matches.slice(0, MAX_PER_GROUP).map(({ command }) => command),
    }));
}
