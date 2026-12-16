import { render, screen } from '@testing-library/react';

import Section from '@/components/Section';

describe('Section', () => {
  it('renders its title as an h2 above the content', () => {
    render(
      <Section title="Lightning Tip Jar">
        <p>Body</p>
      </Section>
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Lightning Tip Jar' });
    expect(
      heading.compareDocumentPosition(screen.getByText('Body')) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('keeps the emoji out of the heading name', () => {
    render(
      <Section title="Support" emoji="⚡">
        <p>Body</p>
      </Section>
    );

    expect(screen.getByText('⚡')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Support$/);
  });

  it('adds the caller class without dropping its own', () => {
    const { container } = render(
      <Section title="Support" className="mt-10">
        <p>Body</p>
      </Section>
    );

    expect(container.querySelector('section')).toHaveClass('w-full', 'mb-6', 'mt-10');
  });
});
