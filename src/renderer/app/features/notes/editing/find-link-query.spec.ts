import { describe, expect, it } from 'vitest';

import { completeLink } from './complete-link';
import { findLinkQuery } from './find-link-query';

describe('findLinkQuery and completeLink', (): void => {
  it('finds the link being typed on the line', (): void => {
    expect(findLinkQuery('See [[Proj', 10)).toEqual({ start: 4, query: 'Proj' });
    expect(findLinkQuery('See [[Plan]] then', 17)).toBeUndefined();
    expect(findLinkQuery('[[a\nb', 5)).toBeUndefined();
  });

  it('completes it with the title and closes it', (): void => {
    const text: string = 'See [[Proj]] now';
    expect(
      completeLink({ text, selectionStart: 10, selectionEnd: 10 }, { start: 4, query: 'Proj' }, 'Project plan'),
    ).toEqual({ text: 'See [[Project plan]] now', selectionStart: 20, selectionEnd: 20 });
  });
});
