import { render, screen } from '@testing-library/react';

import LinkCard from '@/components/LinkCard';

describe('LinkCard', () => {
  it('links internal cards in the same tab', () => {
    render(<LinkCard title="Notes" href="/notes" />);

    const link = screen.getByRole('link', { name: 'Notes' });
    expect(link).toHaveAttribute('href', '/notes');
    expect(link).not.toHaveAttribute('target');
  });

  it('opens external cards in a new tab without leaking the opener', () => {
    render(<LinkCard title="Mempool" href="https://mempool.space" />);

    const link = screen.getByRole('link', { name: 'Mempool' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders plain content when there is no href', () => {
    render(<LinkCard title="Coming soon" />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Coming soon' })).toBeInTheDocument();
  });

  it('uses h2 by default and h3 when nested under a section', () => {
    const { rerender } = render(<LinkCard title="Card" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Card' })).toBeInTheDocument();

    rerender(<LinkCard title="Card" headingLevel="h3" />);
    expect(screen.getByRole('heading', { level: 3, name: 'Card' })).toBeInTheDocument();
  });

  it('prefers cardTitle for the heading and shows the supporting copy', () => {
    render(
      <LinkCard
        title="Full title"
        cardTitle="Short title"
        eyebrow="Tool"
        meta="Free"
        description="What it does"
      >
        <span>Extra</span>
      </LinkCard>
    );

    expect(screen.getByRole('heading', { name: 'Short title' })).toBeInTheDocument();
    for (const text of ['Tool', 'Free', 'What it does', 'Extra']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('shows the image instead of the icon when both are given', () => {
    render(
      <LinkCard title="App" imageSrc="/icons/x-logo.svg" icon={<span data-testid="icon" />} />
    );

    expect(screen.getByRole('img', { name: 'App' })).toBeInTheDocument();
    expect(screen.queryByTestId('icon')).toBeNull();
  });
});
