/**
 * Portfolio data (`/portfolio`): products, OSS contributions, and talks.
 * Edit here to update copy. Bump `projectsLastUpdated` when you revise.
 */

export const projectsLastUpdated = '2026-12-29';

export type ProjectGroup = 'apps' | 'open-source' | 'track-record';

export type ProjectStatus = 'launched' | 'contributor';

export interface ProjectLink {
  href: string;
  label: string;
}

export interface Project {
  id: string;
  group: ProjectGroup;
  title: string;
  status: ProjectStatus;
  /** The products I actively build and use. Sorts first within its group. */
  featured?: boolean;
  tags: string[];
  blurb: string;
  summary?: string;
  preview?: { src: string; alt: string; width: number; height: number };
  links: ProjectLink[];
}

export interface Talk {
  date: string;
  title: string;
  venue: string;
  link?: ProjectLink;
}

export const projects: Project[] = [
  // --- Products ---
  {
    id: 'daily-word',
    summary:
      'A weekday scripture reading, email, and podcast. I write it and run the publishing system behind it.',
    preview: {
      src: '/images/products/morning-portion.webp',
      alt: 'The Morning Portion homepage with the latest scripture reading and email signup.',
      width: 1710,
      height: 1008,
    },
    group: 'apps',
    title: 'The Morning Portion',
    status: 'launched',
    featured: true,
    tags: ['Next.js 16', 'React 19', 'MDX', 'Tailwind CSS', 'Cloudflare Workers'],
    blurb:
      'A publishing product I write and run end to end: a weekday scripture reflection, an email broadcast to subscribers, and a podcast episode, shipped every weekday. Next.js 16 App Router with React 19, an MDX content pipeline (next-mdx-remote + gray-matter), and Tailwind typography, running on Cloudflare Workers through the OpenNext adapter. The archive through May 2026 still lives on this site. The repository is private; the published product is the artifact worth reading.',
    links: [{ href: 'https://morningportion.com', label: 'Visit morningportion.com' }],
  },
  {
    id: 'gis-plugins',
    summary:
      'A QGIS plugin directory that tracks which plugins are ready for QGIS 4. GIS Plugins Weekly, a free email, covers new plugins and readiness changes.',
    preview: {
      src: '/images/products/gis-plugins.webp',
      alt: 'GIS Plugins homepage with a QGIS plugin search box, popular searches, categories, and a GIS Plugins Weekly signup form.',
      width: 1720,
      height: 1014,
    },
    group: 'apps',
    title: 'GIS Plugins',
    status: 'launched',
    featured: true,
    tags: ['Python', 'Static site generator', 'Cloudflare Pages', 'QGIS', 'Static analysis'],
    blurb:
      'An independent QGIS plugin directory and QGIS 4 readiness tracker, rebuilt daily from the public plugins.qgis.org feeds. The generator is Python on the standard library alone and writes a static site served from Cloudflare Pages: search by task, categories, a page per plugin, and share images drawn at build time. The adopt page lists popular plugins that still need a port to QGIS 4, with an automatic port-difficulty estimate on each from a scan of the plugin ZIP’s syntax tree that never runs plugin code. GIS Plugins Weekly sends new plugins, notable updates, and readiness changes once a week. The repository is private, so the live site is the thing to look at.',
    links: [
      { href: 'https://gisplugins.dev', label: 'Visit gisplugins.dev' },
      { href: 'https://gisplugins.dev/newsletter', label: 'GIS Plugins Weekly' },
    ],
  },
  {
    id: 'train-every-day',
    summary:
      'The workout logger I use at the gym. It keeps working without a signal. Try the public demo with sample data.',
    preview: {
      src: '/images/products/train-every-day.webp',
      alt: 'Train Every Day demo log for a sample day, with weekly resistance and cardio progress and a logged 30-minute walk.',
      width: 1720,
      height: 1014,
    },
    group: 'apps',
    title: 'Train Every Day',
    status: 'launched',
    featured: true,
    tags: ['Vanilla JS', 'PWA', 'Cloudflare Workers', 'KV', 'Offline-first'],
    blurb:
      'The workout logger I use on the gym floor every training day. Local-first: entries write to the device first and converge to Cloudflare KV through a commutative merge, so logging keeps working with no signal and a set is never lost to a failed request. Vanilla JavaScript with no framework, no build step, and no runtime dependencies, covered by a dependency-free test suite. Production sits behind Cloudflare Access and holds my own training record, so what you can open here is a separately sanitized build carrying fabricated data and no path back to the real store.',
    links: [
      { href: 'https://train-every-day-demo.brandonsauceda.workers.dev/', label: 'Open the demo' },
    ],
  },
  {
    id: 'home-hive',
    featured: true,
    summary:
      'Preschool learning folded into family evenings, with weekly activities and games a child can play independently. The demo uses an invented week.',
    preview: {
      src: '/images/products/home-hive.webp',
      alt: 'The Home Hive public demo with a topic picker, Learn, Play, and Map tabs, and an invented weather lesson for the week.',
      width: 1720,
      height: 1014,
    },
    group: 'apps',
    title: 'The Home Hive',
    status: 'launched',
    tags: ['Vanilla JS', 'PWA', 'Cloudflare Workers', 'KV', 'Cloudflare Access'],
    blurb:
      'The weekly preschool lesson plan, folded into the evening a family is already having. Preschool rooms are mixed-age, so every activity carries two levels: count to 11 for the class, and count to 20 and backwards for a kid past that. Eight games alongside it, every prompt spoken aloud so a pre-reader can play alone. Cloudflare Worker and KV behind Access, a PWA with no framework or build step, and a week is one JSON file. The real app is private; the demo carries an invented week.',
    links: [{ href: 'https://home-hive-demo.brandonsauceda.workers.dev', label: 'Open the demo' }],
  },
  {
    id: 'health-dashboard',
    group: 'apps',
    title: 'Health Dashboard',
    status: 'launched',
    summary:
      'The dashboard I use to run my own care: weight, medication, labs, training, and a weekly review. The public demo uses an invented person.',
    preview: {
      src: '/images/products/health-dashboard.webp',
      alt: 'Health Dashboard demo home with an invented person’s weight inside a maintenance range, an overdue task, the next dose date, and pens on hand.',
      width: 1720,
      height: 1014,
    },
    tags: ['JavaScript', 'Python', 'Cloudflare Workers', 'KV', 'D1', 'Cloudflare Access'],
    blurb:
      'The dashboard I use to run my own care. A Python emitter reads the raw exports (scale, nutrition, training log, dose ledger, lab results) and turns them into one data file checked against a JSON schema before anything ships. The pages render from that file: a home page with a weight maintenance range, a GLP-1 tracker with a modeled drug level and dose calendar, a fitness journal with body-composition trends and progress photos, lab trends, and a weekly review. It runs as a Cloudflare Worker behind Access, with Web Push reminders on dose night. The live app holds my own records, so the demo runs the same emitter and pages over an invented person: generated measurements, a made-up clinic, and drawn silhouettes in place of photos.',
    links: [
      { href: 'https://health-app-demo.brandonsauceda.workers.dev/', label: 'Open the demo' },
    ],
  },
  {
    id: 'sunday-school',
    summary:
      'The lesson app I teach from on an iPad. Lessons work offline and export as standalone files. The public demo contains original sample lessons.',
    preview: {
      src: '/images/products/sunday-school.webp',
      alt: 'Sunday School demo lesson, One Sheep Missing, with section buttons, a color key for say, do, ask, and hook, and a 30-second prep card.',
      width: 1720,
      height: 1014,
    },
    group: 'apps',
    title: 'Sunday School',
    status: 'launched',
    tags: ['Vanilla JS', 'PWA', 'Service worker', 'Offline-first', 'Cloudflare Workers'],
    blurb:
      'The lesson app I teach from on an iPad, in a classroom where the signal drops. A service worker precaches every lesson in the quarter, so the menu and the lesson open with no network at all; when that is not enough, any lesson or a whole quarter exports as one self-contained HTML file that opens from the Files app with no service worker involved. The menu, the lesson dates, and the badge on this Sunday are generated from the lesson files rather than hand-edited, so adding a lesson is dropping a file in a folder. No framework and no build step beyond a dependency-free Node script, covered by a test suite that runs on node --test. The lessons are written against paid curriculum and the real site sits behind Cloudflare Access, so what you can open here is a demo carrying three sample lessons written from scratch and none of the curriculum.',
    links: [
      {
        href: 'https://sunday-school-demo.brandonsauceda.workers.dev',
        label: 'Open the demo',
      },
    ],
  },

  // --- Open Source ---
  {
    id: 'hubble',
    group: 'open-source',
    title: 'Hubble',
    status: 'contributor',
    tags: ['TypeScript', 'Astro', 'Desktop', 'Open Source'],
    blurb:
      'Hubble is the notepad I keep open all day for my own notes and my agents’ scratch files. Three merged contributions: Windows desktop build support, so the app ships on a second platform; system-follow dark mode, including the Windows title bar overlay; and a workspace-switcher change that drops recent folders so the list shows only the workspaces you chose.',
    links: [
      {
        href: 'https://github.com/bholmesdev/hubble.md/pull/115',
        label: 'PR #115 (Windows build)',
      },
      { href: 'https://github.com/bholmesdev/hubble.md/pull/147', label: 'PR #147 (dark mode)' },
      { href: 'https://github.com/bholmesdev/hubble.md/pull/196', label: 'PR #196 (workspaces)' },
      { href: 'https://github.com/bholmesdev/hubble.md', label: 'GitHub Repo' },
    ],
  },
  {
    id: 'neon-orbit',
    group: 'open-source',
    title: 'Neon Orbit',
    status: 'contributor',
    tags: ['TypeScript', 'Three.js', 'Vite', 'Open Source'],
    blurb:
      'A low-poly space fighter dogfight that runs entirely in the browser, built by ATL BitLab on Three.js. Contributed the power-up system: repair, Overdrive, and Shield pods, with the pickup and expiry handling around them. Merged as PR #6.',
    links: [
      { href: 'https://neon-orbit-eight.vercel.app/', label: 'Play it' },
      { href: 'https://github.com/ATLBitLab/neon-orbit/pull/6', label: 'PR #6' },
      { href: 'https://github.com/ATLBitLab/neon-orbit', label: 'GitHub Repo' },
    ],
  },
  {
    id: 'warp',
    group: 'open-source',
    title: 'Warp',
    status: 'contributor',
    tags: ['Terminal', 'AI', 'Open Source'],
    blurb:
      'Contributed to Warp, the agentic terminal. Fixed repo-picker UX so multi-repo workflows are smoother. See PR #9451.',
    links: [
      { href: 'https://github.com/warpdotdev/warp/pull/9451', label: 'PR #9451' },
      { href: 'https://github.com/warpdotdev/warp/issues/9439', label: 'Issue #9439' },
    ],
  },
  {
    id: 'abbot',
    group: 'open-source',
    title: 'Abbot',
    status: 'contributor',
    tags: ['Python', 'Bitcoin', 'Lightning', 'Nostr', 'Telegram'],
    blurb:
      'Open-source Bitcoin/Lightning automation bot for Nostr and Telegram. Contributed to core features and improvements.',
    links: [{ href: 'https://github.com/ATLBitLab/abbot', label: 'GitHub Repo' }],
  },
  {
    id: 'plebnet-website',
    group: 'open-source',
    title: 'Plebnet Website',
    status: 'contributor',
    tags: ['Next.js', 'Lightning'],
    blurb:
      'Contributor to the Plebnet website, building site features and content for the broader Lightning Network community.',
    links: [{ href: 'https://github.com/plebnet-dev/website', label: 'GitHub Repo' }],
  },

  // --- Track Record ---
  {
    id: 'gda-public-systems',
    group: 'track-record',
    title: 'Georgia Department of Agriculture: Public Web & GIS Systems',
    status: 'launched',
    tags: ['Product leadership', 'GIS', 'Azure', 'C#', 'Public sector'],
    blurb:
      'IT Applications and GIS Manager for state agency systems. Owned public-facing web roadmap, cut citizen wait times 40%, led enterprise ArcGIS program (Esri SAG award), and built cross-agency APIs for five partner organizations. Details available on request, no public repo.',
    links: [{ href: '/Brandon_Sauceda_Resume.pdf', label: 'Résumé (PDF)' }],
  },
];

export interface Publication {
  year: string;
  title: string;
  venue: string;
  authors: string[];
  link?: ProjectLink;
}

export const talks: Talk[] = [
  {
    date: '2023-06-01',
    title: 'GIS Innovation in State Government',
    venue: 'Esri Southeast User Conference',
  },
  {
    date: '2025-03-26',
    title: 'The Price of Tomorrow',
    venue: 'Atlanta BitPlebs',
  },
];

export const publications: Publication[] = [
  {
    year: '2019',
    title: 'GIS Technology Utilization for Rapid Response Teams',
    venue: 'Centers for Disease Control and Prevention (CDC)',
    authors: ['Brandon Sauceda', 'CDC Collaborators'],
  },
];

export const projectGroupLabels: Record<ProjectGroup, string> = {
  apps: 'Products',
  'open-source': 'Open Source Contributions',
  'track-record': 'Track Record',
};
