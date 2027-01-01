/**
 * Notes (`/notes`) — how I actually work with AI right now.
 *
 * Sections follow the order the choice is actually made: the models, the
 * harnesses that run them inside a repo, the interfaces I drive those harnesses
 * from — plus the subscriptions, infrastructure, and utilities underneath.
 * Harness = the agent loop (Claude Code, OpenCode, and Codex); interface =
 * the surface I sit in front of (T3 Code, Grok Bot, Claude Duet and
 * Projects, and Hermes Agent).
 * Experiments live alongside daily tools, distinguished by their badges.
 * The point is the loop, not the chat: give context, let an agent inspect the
 * repo, make edits, run tests/checks, review the output, iterate.
 *
 * Edit here to update copy; bump `fieldNotesLastUpdated` when you revise.
 */

/** ISO date — bump when you revise items or copy. Shown on `/notes`. */
export const fieldNotesLastUpdated = '2027-01-01';

export type FieldNoteStatus =
  'life' | 'coding-agents' | 'models' | 'interfaces' | 'subscriptions' | 'infrastructure' | 'tools';

export type FieldNoteBadge =
  'daily' | 'occasional' | 'experimenting' | 'learning' | 'paused' | 'watching';

/** Product marks drawn beside a subscription. */
export type FieldNoteMark = 'x' | 'grok' | 'cursor' | 'grok-bot';

export interface FieldNoteItem {
  title: string;
  note: string;
  tags?: string[];
  link?: { href: string; label?: string };
  badge?: FieldNoteBadge;
  pros?: string[];
  cons?: string[];
  /** Official homepage URL — used to render a favicon next to the title. */
  homepage?: string;
  /** Local product icon when a shared homepage favicon is not specific enough. */
  icon?: string;
  /** Product marks shown under the title, in this order. */
  marks?: FieldNoteMark[];
}

export interface FieldNoteSection {
  id: FieldNoteStatus;
  title: string;
  blurb: string;
  items: FieldNoteItem[];
}

export const fieldNotesSections: FieldNoteSection[] = [
  {
    id: 'life',
    title: 'Away from the keyboard',
    blurb: 'Faith, Bitcoin, and the things I keep coming back to.',
    items: [
      {
        title: 'Bitcoin',
        note: 'I save in Bitcoin. This is where I explain why and collect the resources I would share with someone curious.',
        link: { href: '/bitcoin', label: 'Why I save in Bitcoin' },
      },
      {
        title: 'Truth Chapel',
        note: 'My church. Livestreams and teaching are available on YouTube.',
        link: {
          href: 'https://www.youtube.com/@TruthChapelUPC/streams',
          label: 'Watch Truth Chapel',
        },
      },
    ],
  },
  {
    id: 'models',
    title: 'Models',
    blurb:
      'Opus 5.6 is the main driver. GPT-6.2 Sol reviews the code, and Gemini gives me a second opinion when I need one. Muse Ember is for chatting, and I am trying DeepSeek V4.1 Flash through Maple AI.',
    items: [
      {
        title: 'Claude Opus 5.6',
        tags: ['anthropic', 'model', 'default'],
        badge: 'daily',
        homepage: 'https://www.anthropic.com',
        note: 'My main driver. The model behind most of my Claude Code sessions — planning, larger edits, and the long, context-heavy, repo-shaped work.',
        pros: [
          'Strong at planning and long sessions',
          'Tight, deterministic output on routine edits',
        ],
      },
      {
        title: 'GPT-6.2 Sol',
        tags: ['openai', 'model', 'code review'],
        badge: 'daily',
        homepage: 'https://openai.com',
        note: 'Mostly my code reviewer. Opus 5.6 writes the change, then Sol reads it.',
        pros: ['A reviewer from a different lab than the model that wrote the code'],
      },
      {
        title: 'Gemini 4 Neon and Gemini Helium',
        tags: ['google', 'model', 'second opinion'],
        badge: 'occasional',
        homepage: 'https://gemini.google.com',
        note: 'A mix of the two when I need a second opinion, and sometimes for orchestration.',
        pros: ['Another perspective outside Claude and GPT'],
      },
      {
        title: 'Muse Ember 1.1',
        tags: ['meta', 'model', 'chat', 'opencode'],
        badge: 'occasional',
        homepage: 'https://dev.meta.ai',
        note: 'Meta’s small model. I use it just to chat with, because I like how it talks. I run it through OpenCode with an API key.',
      },
      {
        title: 'DeepSeek V4.1 Flash 1214',
        tags: ['deepseek', 'model', 'open weights', 'maple ai'],
        badge: 'experimenting',
        homepage: 'https://www.deepseek.com',
        note: 'The December update to DeepSeek’s Flash model. I use it through Maple AI rather than DeepSeek’s own API, mainly with Hermes Agent.',
        pros: ['Open weights, served by a private provider'],
      },
    ],
  },
  {
    id: 'coding-agents',
    title: 'Harnesses',
    blurb:
      'The agent loop itself — the thing that takes a model, gives it tools, and lets it inspect a repo, edit, and run checks. Claude Code carries the daily work; Codex handles code review, and OpenCode cleans up my dictation and covers models I reach with an API key. I drive them from T3 Code.',
    items: [
      {
        title: 'Claude Code',
        tags: ['anthropic', 'cli', 'coding agent'],
        badge: 'daily',
        homepage: 'https://claude.ai',
        note: 'My default harness for high-context, repo-shaped work — planning, larger edits, and longer sessions where keeping the whole repo in view matters. Runs the Claude models; I drive it from T3 Code.',
        pros: ['Strong at planning and repo-shaped work', 'Holds context across longer sessions'],
      },
      {
        title: 'Codex',
        tags: ['openai', 'cli', 'coding agent'],
        badge: 'daily',
        homepage: 'https://openai.com',
        note: 'Where GPT-6.2 Sol reviews code. I drive it through T3 Code, mostly as a second read on what Claude Code wrote.',
        pros: ['Quick to inspect a repo and review a change', 'Clean inside T3 Code'],
      },
      {
        title: 'OpenCode',
        tags: ['open source', 'cli', 'coding agent'],
        badge: 'occasional',
        homepage: 'https://opencode.ai',
        note: 'The open-source harness. I use it sometimes, to run AI processing on my Hex dictations. My API keys are set up here, so it is also where I use Muse.',
        pros: ['Vendor-neutral, so I can try models from other providers'],
        cons: ['One more harness to keep configured next to Claude Code'],
      },
    ],
  },
  {
    id: 'interfaces',
    title: 'Interfaces',
    blurb:
      'T3 Code is my main coding interface, and its MCP servers let the others work on my machines. I use Grok Bot daily and have started using Claude Duet and Claude Projects more. Hermes Agent is an experiment.',
    items: [
      {
        title: 'T3 Code',
        tags: ['interface', 'multi-harness', 'daily driver'],
        badge: 'daily',
        homepage: 'https://t3.codes',
        note: 'My main interface and where I spend most of my time. Not a harness — it sits on top of Claude Code, OpenCode, and Codex and lets me run them from one window, with my models pinned to keyboard shortcuts so switching is a keystroke instead of a context rebuild. Lately I lean on its MCP servers most: Claude Duet, Claude Projects, and Grok Bot connect through them to start and follow work on my machines.',
        pros: [
          'One interface over my coding harnesses',
          'Switch models and harnesses without leaving the flow',
          'MCP servers open my machines to the other assistants I use',
        ],
      },
      {
        title: 'Grok Bot',
        tags: ['spacexsi', 'personal agent', 'app'],
        badge: 'daily',
        homepage: 'https://grok.com',
        note: 'The assistant I use every day. It runs on its own cloud computer, signs into apps the way I would, and keeps working with my laptop closed. Occasional Cursor work happens through here rather than in a separate harness I sit in. It also connects to T3 Code over MCP, so it can do things on my own machines. It comes with my X Subscription.',
        pros: ['Keeps working without my machine on', 'Dispatches Cursor cloud agents'],
      },
      {
        title: 'Claude Duet and Projects',
        tags: ['anthropic', 'personal agent', 'desktop', 'web'],
        badge: 'occasional',
        homepage: 'https://claude.com/product/claude-duet',
        icon: '/icons/tools/claude-duet.svg',
        note: 'Two parts of Claude’s desktop and web apps that I have started using more, together. Duet is an ongoing thread that works in my connected apps and comes back when it needs my attention or approval. Projects splits bigger work into several threads. Both run work on my machines through T3 Code’s MCP.',
        link: { href: 'https://claude.com/product/claude-duet', label: 'Claude Duet' },
        pros: [
          'Carries over my Claude memory, skills, and connected apps',
          'Keeps working while I am away',
        ],
      },
      {
        title: 'Hermes Agent',
        tags: ['nous research', 'personal agent', 'open source'],
        badge: 'experimenting',
        homepage: 'https://hermesagent.com',
        note: 'Nous Research’s open-source agent. I have installed it again and am experimenting with it, running DeepSeek V4.1 Flash 1214 through the Maple AI API.',
        pros: ['Open source, and I choose the model provider'],
      },
    ],
  },
  {
    id: 'subscriptions',
    title: 'Subscriptions',
    blurb:
      'The paid plans that make the stack work — a different kind of thing from the agents and models they unlock.',
    items: [
      {
        title: 'The X Subscription',
        tags: ['spacexsi', 'Super tier', '$100/mo'],
        badge: 'daily',
        homepage: 'https://x.com',
        marks: ['x', 'grok', 'cursor', 'grok-bot'],
        note: 'SpaceXSI’s bundle of Grok, Cursor, and X, on the Super tier at $100/mo. I mostly use it for Grok Bot, with occasional Cursor use on the same plan.',
        pros: [
          'One plan covers Grok, Grok Bot, Cursor, and X',
          'Replaces what used to be three separate subscriptions',
        ],
      },
      {
        title: 'Claude Max',
        tags: ['anthropic', '$100/mo'],
        badge: 'daily',
        homepage: 'https://claude.ai',
        note: 'My $100/month Claude plan, now simply called Max. It covers Claude Code through T3 Code, plus Claude Duet and Claude Projects.',
        pros: [
          'Room for longer Claude Code runs',
          '$100/month in API credits for my own builds and API-backed third-party tools, including dictation software',
        ],
      },
      {
        title: 'ChatGPT Pro 100',
        tags: ['openai', '$100/mo'],
        badge: 'daily',
        homepage: 'https://chatgpt.com',
        icon: '/icons/tools/openai.com.png',
        note: 'My $100/month plan for Codex, mostly code review with GPT-6.2 Sol.',
        pros: [
          '$100/month in API credits for my own builds and API-backed third-party tools, including dictation software',
        ],
      },
      {
        title: 'Maple AI',
        tags: ['private AI', 'API', 'ACP'],
        badge: 'experimenting',
        homepage: 'https://maple.ai',
        note: 'A private AI provider that runs open models inside secure enclaves, so Maple says it cannot read the chats. I skip the Maple Work app itself: Hermes Agent uses the API, and T3 Code has Maple as a provider over ACP.',
        pros: [
          'Open models without sending prompts to the model maker',
          'Works inside the tools I already use',
        ],
      },
    ],
  },
  {
    id: 'infrastructure',
    title: 'Infrastructure',
    blurb:
      'Where the work and the sites actually live — the Mac, the always-on VPS, my in-house Git server, hosting, and DNS.',
    items: [
      {
        title: 'M1 MacBook Pro',
        tags: ['apple silicon', 'local environment', 'hardware'],
        badge: 'daily',
        homepage: 'https://www.apple.com',
        note: 'Where the work actually happens. Not an AI tool, but the machine the harnesses edit on and the checks run against, and the default over the VPS for nearly everything. Still plenty of headroom for the whole stack of CLIs, editors, and a browser at once.',
        pros: ['Handles the full local toolchain comfortably', 'Quiet, cool, and always ready'],
      },
      {
        title: 'Hostinger VPS',
        tags: ['hostinger', 'KVM 4', 'Ubuntu 24.04'],
        badge: 'daily',
        homepage: 'https://www.hostinger.com',
        note: 'My always-on Linux box — a Hostinger KVM 4 on Ubuntu 24.04. Workers handle all of my public web apps, so this server is for the work behind them: an always-on T3 Code host I can reach from anywhere through T3 Connect or Grok Bot, the runners for my Forgejo repositories, and a Tailscale exit node. No public web ports are open; SSH only listens on Tailscale.',
        link: { href: 'https://www.hostinger.com?REFERRALCODE=62HBRANDOYK4', label: 'my referral' },
        pros: [
          'Always-on T3 Code host when my Mac is closed',
          'SSH over Tailscale only — no public ports open',
          'Doubles as a Tailscale exit node with automated daily backups',
        ],
        cons: ['I own the patching, backups, and uptime myself'],
      },
      {
        title: 'Forgejo',
        tags: ['git', 'self-hosted', 'CI runners', 'open source'],
        badge: 'daily',
        homepage: 'https://forgejo.org',
        note: 'Where my repositories live now. Forgejo runs on my own server, in house. The runners are mine too, on the VPS, and I mirror to GitHub as needed.',
        link: { href: 'https://forgejo.org', label: 'Forgejo' },
        pros: [
          'My repositories and CI on servers I control',
          'GitHub becomes a mirror I can choose',
        ],
        cons: ['Backups, upgrades, and runner upkeep are mine too'],
      },
      {
        title: 'Cloudflare',
        tags: ['Workers', 'R2', 'Access', 'DNS', 'domains'],
        badge: 'daily',
        homepage: 'https://www.cloudflare.com',
        note: 'One platform underneath my sites: Workers hosts the public apps, including this one and morningportion.com; R2 holds files and object storage; Access keeps private apps behind a login; DNS and Registrar handle my domains. Next.js apps deploy through OpenNext, while simpler sites ship as plain assets.',
        pros: [
          'Hosting, storage, private-app access, and domains in one dashboard',
          'OpenNext for Next.js; plain assets for simpler sites',
        ],
        cons: [
          'The Workers runtime is not Node, so some npm packages need a compatibility flag or a swap',
        ],
      },
    ],
  },
  {
    id: 'tools',
    title: 'Tools',
    blurb: 'Companion utilities and helper surfaces that support my workflow.',
    items: [
      {
        title: 'Hex',
        tags: ['voice', 'dictation', 'macOS', 'Windows', 'Linux', 'open source'],
        badge: 'daily',
        homepage: 'https://anoma.ly/hex/',
        icon: '/icons/tools/hex.svg',
        note: 'Free, open-source local dictation from Anomaly, the team behind OpenCode. My dictation tool on the desktop: hold a shortcut, speak, and it transcribes on the device and pastes into the app I am using. I run the Cohere Transcribe 2 model locally. Post-processing is optional, and I run mine through OpenCode.',
        link: { href: 'https://anoma.ly/hex/', label: 'Hex' },
        pros: [
          'Runs on Mac, Windows and Linux at no cost',
          'On-device transcription with Cohere Transcribe 2',
          'AI post-processing through OpenCode when I want it',
        ],
      },
      {
        title: 'Superwhisper',
        tags: ['voice', 'dictation', 'mobile'],
        badge: 'daily',
        homepage: 'https://superwhisper.com',
        note: 'My dictation app on mobile. Hex covers the desktop.',
      },
      {
        title: 'Tailscale',
        tags: ['vpn', 'network'],
        badge: 'daily',
        homepage: 'https://tailscale.com',
        note: 'Zero-config mesh VPN that keeps my machines and VPS reachable securely.',
        pros: ['Simple secure networking across devices', 'Works well for remote agent access'],
      },
    ],
  },
];
