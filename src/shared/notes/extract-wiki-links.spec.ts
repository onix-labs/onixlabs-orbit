import { describe, expect, it } from 'vitest';

import { extractWikiLinks } from './extract-wiki-links';

describe('extractWikiLinks', (): void => {
  it('finds each linked title once', (): void => {
    expect(extractWikiLinks('See [[Plan]], [[ Budget | money ]] and [[plan]] again.')).toEqual(['Plan', 'Budget']);
  });

  it('ignores links in code', (): void => {
    expect(extractWikiLinks('```\n[[Hidden]]\n```\n`[[Inline]]` and [[Shown]]')).toEqual(['Shown']);
  });
});
