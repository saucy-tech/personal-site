/**
 * Slug and title of every post, newest first, for client-side search (the command palette).
 * Client code must use this instead of `@/utils/posts`, which carries every post body.
 * `posts-index.test.ts` fails when a row is missing or stale; add or fix the row it prints.
 */
export const postsIndex: { slug: string; title: string }[] = [
  { slug: '2025-06-24-psalm-1-tale-of-two-ways', title: 'Psalm 1: The Tale of Two Ways' },
  {
    slug: '2025-06-08-pentecost-sunday-day-changed-everything',
    title: 'Pentecost Sunday: The Day That Changed Everything',
  },
  {
    slug: '2025-06-06-architecture-of-inaction',
    title: 'The Architecture of Inaction: How Perfectionism Kills Creativity',
  },
  { slug: '2024-03-10-creating-reflecting-capturing', title: 'Creating, Reflecting, Capturing' },
  { slug: '2024-03-05-five-types-of-wealth', title: 'Five Types of Wealth' },
];
