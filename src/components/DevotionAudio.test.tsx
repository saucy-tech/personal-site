import { render, screen } from '@testing-library/react';

import DevotionAudio from '@/components/DevotionAudio';

describe('DevotionAudio', () => {
  it('names the player after the devotion and offers the file as a fallback', () => {
    render(<DevotionAudio src="/audio/mercy.mp3" title="Mercy" />);

    expect(screen.getByRole('region', { name: 'Listen to this devotion' })).toBeInTheDocument();
    const player = screen.getByLabelText('Audio recording of Mercy');
    expect(player).toHaveAttribute('src', '/audio/mercy.mp3');
    expect(player).toHaveAttribute('controls');
    // Only metadata loads until the reader presses play.
    expect(player).toHaveAttribute('preload', 'metadata');
    expect(screen.getByRole('link', { name: 'Download the recording' })).toHaveAttribute(
      'href',
      '/audio/mercy.mp3'
    );
  });
});
