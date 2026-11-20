import { describe, expect, it } from 'vitest';

import { prefixSubject } from './prefix-subject';

describe('prefixSubject', (): void => {
  it('adds the prefix once', (): void => {
    expect(prefixSubject('Re', 'Lunch')).toBe('Re: Lunch');
    expect(prefixSubject('Re', 'RE: Lunch')).toBe('RE: Lunch');
    expect(prefixSubject('Fwd', 'Re: Lunch')).toBe('Fwd: Re: Lunch');
  });
});
