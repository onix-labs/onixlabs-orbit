import { describe, expect, it } from 'vitest';

import { rewriteWikiLinks } from './rewrite-wiki-links';
import type { RewrittenLinks } from './rewritten-links';

describe('rewriteWikiLinks', (): void => {
  it('points links at the new title, keeping labels, ignoring case and spacing', (): void => {
    const result: RewrittenLinks = rewriteWikiLinks(
      'See [[Project  plan]], [[project plan|the plan]] and [[Other]].',
      new Set<string>(['project plan']),
      'Roadmap',
    );
    expect(result).toEqual({ body: 'See [[Roadmap]], [[Roadmap|the plan]] and [[Other]].', count: 2 });
  });

  it('leaves links inside code alone', (): void => {
    const body: string = 'Use `[[Plan]]` to link.\n```\n[[Plan]]\n```\nReal: [[Plan]]';
    expect(rewriteWikiLinks(body, new Set<string>(['plan']), 'Roadmap')).toEqual({
      body: 'Use `[[Plan]]` to link.\n```\n[[Plan]]\n```\nReal: [[Roadmap]]',
      count: 1,
    });
  });

  it('changes nothing when no link matches', (): void => {
    expect(rewriteWikiLinks('No links', new Set<string>(['plan']), 'Roadmap')).toEqual({ body: 'No links', count: 0 });
  });
});
