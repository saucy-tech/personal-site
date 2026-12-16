import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import CommandPalette from '@/components/CommandPalette';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

// jsdom has <dialog> but not its methods. Mirror the browser: focus goes back to the opener,
// then `close` fires.
let opener: Element | null = null;

beforeAll(async () => {
  // Warm the lazy chunk: its first transform can outlast findBy's one-second wait.
  await import('./CommandPaletteDialog');

  HTMLDialogElement.prototype.showModal = function showModal() {
    opener = document.activeElement;
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    if (opener instanceof HTMLElement) opener.focus();
    act(() => {
      this.dispatchEvent(new Event('close'));
    });
  };
  Element.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  push.mockClear();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-appearance');
  window.history.replaceState(null, '', '/');
});

async function openWithButton() {
  render(<CommandPalette />);
  const button = screen.getByRole('button', { name: 'Search' });
  button.focus();
  fireEvent.click(button);
  const input = await screen.findByRole('combobox', { name: 'Search the site' });
  return { button, input };
}

const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
const activeOption = (input: HTMLElement) =>
  document.getElementById(input.getAttribute('aria-activedescendant') ?? '');

describe('CommandPalette', () => {
  it('hides the button until hydration', () => {
    expect(renderToString(<CommandPalette />)).toContain('invisible');
    render(<CommandPalette />);
    expect(screen.getByRole('button', { name: 'Search' })).not.toHaveClass('invisible');
  });

  it('opens as a named dialog with a wired-up combobox and listbox', async () => {
    const { input } = await openWithButton();

    expect(screen.getByRole('dialog', { name: 'Search' })).toContainElement(input);
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('listbox', { name: 'Results' });
    expect(input).toHaveAttribute('aria-controls', list.id);
    expect(within(list).getByRole('group', { name: 'Pages' })).toBeInTheDocument();
    expect(activeOption(input)).toHaveAttribute('aria-selected', 'true');
    expect(within(list).getAllByRole('option', { selected: true })).toHaveLength(1);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }])('opens with %o+K', async (modifier) => {
    render(<CommandPalette />);
    expect(fireEvent.keyDown(document.body, { key: 'k', ...modifier })).toBe(false);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('leaves Cmd/Ctrl+K alone in form fields and other chords', () => {
    render(
      <>
        <CommandPalette />
        <input aria-label="Email" />
        <textarea aria-label="Memo" />
      </>
    );
    for (const name of ['Email', 'Memo']) {
      const event = { key: 'k', ctrlKey: true };
      expect(fireEvent.keyDown(screen.getByLabelText(name), event)).toBe(true);
    }
    expect(fireEvent.keyDown(document.body, { key: 'k' })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: 'K', ctrlKey: true, shiftKey: true })).toBe(
      true
    );
  });

  it('does not open over another modal', () => {
    render(
      <>
        <CommandPalette />
        <dialog open>Subscribe</dialog>
      </>
    );
    expect(fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })).toBe(true);
  });

  it('moves with the arrow keys, wraps, and opens the active result with Enter', async () => {
    const { input } = await openWithButton();
    const options = screen.getAllByRole('option');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(activeOption(input)).toBe(options.at(-1));
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(activeOption(input)).toBe(options[0]);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    type(input, 'hubble');
    expect(activeOption(input)).toHaveTextContent('Hubble');
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(push).toHaveBeenCalledWith('/portfolio#hubble');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('fires hashchange for a same-page target, even when the hash is already current', async () => {
    window.history.replaceState(null, '', '/portfolio#hubble');
    const onHashChange = jest.fn();
    window.addEventListener('hashchange', onHashChange);
    const { input } = await openWithButton();

    type(input, 'hubble');
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => expect(onHashChange).toHaveBeenCalledTimes(1));
    expect(push).not.toHaveBeenCalled();
    window.removeEventListener('hashchange', onHashChange);
  });

  it('switches appearance and palette through the theme store', async () => {
    const { button, input } = await openWithButton();
    type(input, 'light mode');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(document.documentElement).toHaveAttribute('data-appearance', 'light');
    expect(localStorage.getItem('saucy-appearance')).toBe('light');

    fireEvent.click(button);
    type(await screen.findByRole('combobox'), 'palette');
    fireEvent.click(screen.getByRole('option', { name: 'Green palette' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'green');

    fireEvent.click(button);
    await screen.findByRole('combobox');
    expect(screen.getByRole('option', { name: /Light mode/ })).toHaveTextContent('Current');
    expect(screen.getByRole('option', { name: /Green palette/ })).toHaveTextContent('Current');
  });

  it('announces an empty result and ignores Enter', async () => {
    const { input } = await openWithButton();
    type(input, 'zzzz');

    expect(screen.getByRole('status')).toHaveTextContent('No matches for “zzzz”');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(push).not.toHaveBeenCalled();
  });

  it('keeps Tab inside the dialog', async () => {
    const { input } = await openWithButton();
    const closeButton = screen.getByRole('button', { name: 'Close' });

    fireEvent.keyDown(input, { key: 'Tab', shiftKey: true });
    expect(closeButton).toHaveFocus();
    fireEvent.keyDown(closeButton, { key: 'Tab' });
    expect(input).toHaveFocus();
  });

  it.each([
    ['the Close button', () => fireEvent.click(screen.getByRole('button', { name: 'Close' }))],
    ['the backdrop', () => fireEvent.click(screen.getByRole('dialog'))],
    [
      'Ctrl+K again',
      () => fireEvent.keyDown(screen.getByRole('combobox'), { key: 'k', ctrlKey: true }),
    ],
  ])('closes with %s and returns focus to the button', async (_name, dismiss) => {
    const { button } = await openWithButton();
    dismiss();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
