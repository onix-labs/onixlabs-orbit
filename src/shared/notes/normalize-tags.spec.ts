import { describe, expect, it } from 'vitest';

import { normalizeTags } from './normalize-tags';

describe('normalizeTags', (): void => {
  it('tidies and de-duplicates tags', (): void => {
    expect(normalizeTags(['#Work', 'work', ' Big Ideas ', '', '##'])).toEqual(['work', 'big-ideas']);
  });
});
