import { describe, expect, it } from 'vitest';

import { buildFullTextQuery } from './build-full-text-query';

describe('buildFullTextQuery', (): void => {
  it('quotes each word as a prefix', (): void => {
    expect(buildFullTextQuery('  roadmap  "q4 OR')).toBe('"roadmap"* "q4"* "OR"*');
  });

  it('answers undefined for nothing', (): void => {
    expect(buildFullTextQuery('  " ')).toBeUndefined();
  });
});
