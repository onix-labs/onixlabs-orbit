import { describe, expect, it } from 'vitest';

import { countWords } from './count-words';

describe('countWords', (): void => {
  it('counts words, not Markdown', (): void => {
    expect(countWords("# Hello there\n\n- [ ] it's a **bold** move — really")).toBe(7);
  });

  it('counts nothing in an empty note', (): void => {
    expect(countWords('')).toBe(0);
  });
});
