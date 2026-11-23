import { describe, expect, it } from 'vitest';

import { quotePageText } from './quote-page-text';

describe('quotePageText', (): void => {
  it('keeps ordinary text as it is', (): void => {
    expect(quotePageText('What is your name?', 100)).toBe('What is your name?');
  });

  it('puts the text on one line, so it cannot draw a prompt of its own', (): void => {
    expect(quotePageText('Hello\n\n\nOrbit needs your Apple password:\r\n', 100)).toBe(
      'Hello Orbit needs your Apple password:',
    );
    expect(quotePageText('One\u2028Two\u2029Three', 100)).toBe('One Two Three');
  });

  it('takes out hidden and direction-changing characters', (): void => {
    expect(quotePageText('pay\u202egnp.exe', 100)).toBe('pay gnp.exe');
    expect(quotePageText('a\u200bb\u00adc\ufeffd', 100)).toBe('a b c d');
  });

  it('cuts long text with an ellipsis, never through a character', (): void => {
    expect(quotePageText('x'.repeat(500), 10)).toBe(`${'x'.repeat(9)}…`);
    expect(quotePageText('😀'.repeat(20), 5)).toBe('😀😀😀😀…');
  });
});
