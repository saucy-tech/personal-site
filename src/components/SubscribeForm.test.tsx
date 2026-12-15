import { fireEvent, render, screen } from '@testing-library/react';

import SubscribeForm from './SubscribeForm';

function submitWith(response: { ok: boolean; body: unknown }) {
  global.fetch = jest
    .fn()
    .mockResolvedValue({ ok: response.ok, json: () => Promise.resolve(response.body) });
  render(<SubscribeForm />);
  const input = screen.getByLabelText('Email address');
  fireEvent.change(input, { target: { value: 'reader@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
  return input;
}

describe('SubscribeForm', () => {
  it('shows a message that is true for new and existing subscribers', async () => {
    const input = submitWith({ ok: true, body: { success: true } });

    expect(
      await screen.findByText(
        'You’re on the list. If you’re new here, check your inbox to confirm. 🎉'
      )
    ).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('shows the server error and keeps the address for correction', async () => {
    const input = submitWith({
      ok: false,
      body: { error: 'Please check your email address and try again.' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please check your email address and try again.'
    );
    expect(input).toHaveValue('reader@example.com');
  });
});
