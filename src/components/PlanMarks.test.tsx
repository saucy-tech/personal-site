import { render, screen } from '@testing-library/react';

import { PlanMarks } from '@/components/PlanMarks';

describe('PlanMarks', () => {
  it('labels each mark in text, in order, and hides the artwork from assistive tech', () => {
    const { container } = render(<PlanMarks ids={['x', 'grok', 'cursor', 'grok-bot']} />);

    expect(screen.getByRole('list', { name: 'Included products' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'X',
      'Grok',
      'Cursor',
      'Grok Bot',
    ]);
    const marks = container.querySelectorAll('svg');
    expect(marks).toHaveLength(4);
    for (const mark of marks) {
      expect(mark).toHaveAttribute('aria-hidden', 'true');
      expect(mark).toHaveClass('fill-current');
    }
  });
});
