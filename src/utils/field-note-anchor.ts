/** Element id of a `/notes` card, derived from its title, so other surfaces can deep-link to it. */
export function fieldNoteAnchor(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  // The prefix keeps card ids apart from the section ids on the same page.
  return `note-${slug}`;
}
