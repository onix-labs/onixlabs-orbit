import { describe, expect, it } from 'vitest';

import { putBeforeQuote } from './put-before-quote';

describe('putBeforeQuote', (): void => {
  it('puts the text just inside the draft’s body, above the quote', (): void => {
    expect(putBeforeQuote('<p>Hi</p>', '<html><head></head><body dir="ltr"><div>Quote</div></body></html>')).toBe(
      '<html><head></head><body dir="ltr"><p>Hi</p><div>Quote</div></body></html>',
    );
  });

  it('puts it in front of a draft with no body tag, and alone when there is no draft body', (): void => {
    expect(putBeforeQuote('<p>Hi</p>', '<div>Quote</div>')).toBe('<p>Hi</p><div>Quote</div>');
    expect(putBeforeQuote('<p>Hi</p>', undefined)).toBe('<p>Hi</p>');
  });
});
