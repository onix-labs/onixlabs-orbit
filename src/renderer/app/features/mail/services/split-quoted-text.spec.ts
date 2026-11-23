import { describe, expect, it } from 'vitest';

import { splitQuotedText } from './split-quoted-text';

describe('splitQuotedText', (): void => {
  it('folds the quoted earlier message under its "wrote:" line', (): void => {
    expect(splitQuotedText('Sounds good.\n\nOn Tue, 3 Nov 2026, Sam wrote:\n> Lunch?\n> Friday')).toEqual({
      main: 'Sounds good.',
      quoted: 'On Tue, 3 Nov 2026, Sam wrote:\n> Lunch?\n> Friday',
    });
  });

  it('folds a run of quoted lines that goes to the end', (): void => {
    expect(splitQuotedText('Yes.\n> Are you in?\n> Thanks').quoted).toBe('> Are you in?\n> Thanks');
  });

  it('keeps a message whole when it answers between the quotes, or is all quote', (): void => {
    expect(splitQuotedText('> Lunch?\nYes\n> Friday?\nNo').quoted).toBe('');
    expect(splitQuotedText('> only a quote').quoted).toBe('');
    expect(splitQuotedText('Just text.').quoted).toBe('');
  });
});
