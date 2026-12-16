import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import SubscribeCard from '@/components/SubscribeCard';

beforeAll(() => {
  // jsdom has no dialog methods.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

describe('SubscribeCard', () => {
  it('is a plain button holding only phrasing content', () => {
    render(<SubscribeCard context="post" />);

    const trigger = screen.getByRole('button', { name: /Enjoyed this post/ });
    expect(trigger).toHaveAttribute('type', 'button');
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger.querySelector('h1, h2, h3, h4, p, div')).toBeNull();
  });

  it('opens a labelled dialog focused on the email field, and closes it', () => {
    render(<SubscribeCard context="post" />);
    fireEvent.click(screen.getByRole('button', { name: /Enjoyed this post/ }));

    expect(screen.getByRole('dialog', { name: /Subscribe/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveFocus();

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveAttribute('type', 'button');
    fireEvent.click(close);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
