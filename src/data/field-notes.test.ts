import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { fieldNotesSections } from './field-notes';

const publicDir = path.join(process.cwd(), 'public');

/** Every icon `/notes` renders, resolved the way `ToolFavicon` in the page does. */
const referencedIcons = fieldNotesSections
  .flatMap((entry) => entry.items)
  .flatMap((item) => {
    if (!item.homepage || item.marks) return [];
    const hostname = new URL(item.homepage).hostname.replace(/^www\./, '');
    return [item.icon ?? `/icons/tools/${hostname}.png`];
  });

const section = (id: string) => fieldNotesSections.find((entry) => entry.id === id)!;

describe('current notes stack', () => {
  it('keeps daily models distinct from occasional use and experiments', () => {
    const models = section('models').items;
    expect(models.filter((item) => item.badge === 'daily').map((item) => item.title)).toEqual([
      'Claude Opus 5.6',
      'GPT-6.2 Sol',
      'Claude Fable 5.2',
    ]);
    expect(models.find((item) => item.title === 'Grok 4.7')?.badge).toBe('occasional');
    expect(models.find((item) => item.title === 'Claude Opus 5.6')?.tags).toContain('default');
    expect(models.map((item) => item.title)).toEqual([
      'Claude Opus 5.6',
      'GPT-6.2 Sol',
      'Claude Fable 5.2',
      'Gemini 4 Neon and Gemini Helium',
      'Muse Wonder',
      'Grok 4.7',
      'DeepSeek V4.1 Flash 1214',
      'Qwen3.8-27B',
    ]);
    for (const title of [
      'Claude Opus 5.5',
      'GPT-6 Astra',
      'Claude Fable 5.1',
      'GPT-6.1 Sol',
      'GPT-6.1 Terra',
    ]) {
      expect(models.map((item) => item.title)).not.toContain(title);
    }
  });
  it('orders each section from daily to occasional to experimenting', () => {
    const rank: Record<string, number> = { daily: 0, occasional: 1, experimenting: 2 };
    for (const entry of fieldNotesSections) {
      const ranks = entry.items
        .filter((item) => item.badge && item.badge in rank)
        .map((item) => rank[item.badge!]);
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it('keeps Grok Bot daily and Claude Duet and Projects occasional', () => {
    const interfaces = section('interfaces').items;
    expect(interfaces.find((item) => item.title === 'Grok Bot')?.badge).toBe('daily');
    expect(interfaces.find((item) => item.title === 'Claude Duet')?.badge).toBe('occasional');
    expect(interfaces.find((item) => item.title === 'Claude Projects')?.badge).toBe('occasional');
    expect(section('interfaces').blurb).toContain('I use Grok Bot daily');
    expect(section('interfaces').blurb).toContain(
      'started using Claude Duet and Claude Projects more'
    );
  });

  it('groups assistants with interfaces rather than a separate evaluating section', () => {
    expect(section('coding-agents').items.map((item) => item.title)).toEqual([
      'Claude Code',
      'OpenCode',
      'Codex',
    ]);
    expect(section('coding-agents').items.find((item) => item.title === 'Codex')?.badge).toBe(
      'daily'
    );
    expect(section('interfaces').items.map((item) => item.title)).toEqual([
      'T3 Code',
      'Grok Bot',
      'Claude Duet',
      'Claude Projects',
      'Hermes Agent',
      'Muse',
    ]);
    expect(fieldNotesSections.map((entry) => entry.id)).not.toContain('evaluating');
  });

  it('lists the X subscription on Super, not Premium', () => {
    const plan = section('subscriptions').items.find(
      (item) => item.title === 'The X Subscription'
    )!;
    expect(plan.tags).toContain('Super tier');
    expect(plan.note).toContain('Super');
    expect(plan.note).not.toContain('Premium');
    expect(
      section('subscriptions')
        .items.flatMap((item) => [item.note, ...(item.pros ?? [])])
        .join(' ')
    ).not.toContain('Premium');
  });

  it('uses the same icon for ChatGPT and Codex', () => {
    const codex = section('coding-agents').items.find((item) => item.title === 'Codex')!;
    const chatgpt = section('subscriptions').items.find(
      (item) => item.title === 'ChatGPT Pro 100'
    )!;
    expect(chatgpt.badge).toBe('daily');
    expect(chatgpt.icon).toBe(`/icons/tools/${new URL(codex.homepage!).hostname}.png`);
  });

  it('documents the Claude Max API-credit benefit', () => {
    const plan = section('subscriptions').items.find((item) => item.title === 'Claude Max')!;
    expect(plan.tags).toContain('$100/mo');
    expect(plan.pros).toContainEqual(expect.stringContaining('$100/month in API credits'));
    expect(plan.pros).toContainEqual(expect.stringContaining('dictation software'));
  });

  it('condenses Cloudflare and keeps dictation tools in Tools', () => {
    const cloudflare = section('infrastructure').items.filter((item) =>
      item.title.startsWith('Cloudflare')
    );
    expect(cloudflare).toHaveLength(1);
    expect(cloudflare[0].tags).toEqual(expect.arrayContaining(['Workers', 'R2', 'Access', 'DNS']));
    const tools = section('tools').items;
    expect(tools.find((item) => item.title === 'Superwhisper')?.tags).toContain('mobile');
    const hex = tools.find((item) => item.title === 'Hex');
    expect(hex?.badge).toBe('daily');
    expect(hex?.tags).toEqual(expect.arrayContaining(['macOS', 'Windows', 'Linux']));
  });

  it('has a local image for every product icon and homepage favicon', () => {
    expect(referencedIcons.filter((icon) => !existsSync(path.join(publicDir, icon)))).toEqual([]);
  });

  it('has no orphaned files in public/icons/tools', () => {
    const orphans = readdirSync(path.join(publicDir, 'icons/tools'))
      .map((name) => `/icons/tools/${name}`)
      .filter((icon) => !referencedIcons.includes(icon));
    // Delete the file, or reference it from src/data/field-notes.ts.
    expect(orphans).toEqual([]);
  });
});
