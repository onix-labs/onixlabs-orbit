import { describe, expect, it } from 'vitest';

import { inlineCompletion } from './inline-completion';

describe('inlineCompletion', (): void => {
  it('fills in the rest of a site the user has been to', (): void => {
    expect(inlineCompletion('git', ['https://github.com/onix-labs/orbit'])).toEqual({
      text: 'github.com',
      url: 'https://github.com/',
    });
  });

  it('keeps what was typed as it was typed, and leaves out www', (): void => {
    expect(inlineCompletion('Wik', ['https://www.wikipedia.org/wiki/Cat'])).toEqual({
      text: 'Wikipedia.org',
      url: 'https://www.wikipedia.org/',
    });
  });

  it('completes the path once a slash is typed', (): void => {
    expect(inlineCompletion('github.com/on', ['https://github.com/onix-labs/orbit/'])).toEqual({
      text: 'github.com/onix-labs/orbit',
      url: 'https://github.com/onix-labs/orbit/',
    });
  });

  it('completes nothing for words, a whole address, or what no address starts with', (): void => {
    expect(inlineCompletion('git hub', ['https://github.com/'])).toBeUndefined();
    expect(inlineCompletion('github.com', ['https://github.com/'])).toBeUndefined();
    expect(inlineCompletion('hub', ['https://github.com/'])).toBeUndefined();
    expect(inlineCompletion('https://gi', ['https://github.com/'])).toBeUndefined();
    expect(inlineCompletion('fi', ['file:///etc/passwd'])).toBeUndefined();
  });
});
