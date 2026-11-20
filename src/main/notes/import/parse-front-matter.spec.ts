import { describe, expect, it } from 'vitest';

import type { FrontMatter } from './front-matter';
import { parseFrontMatter } from './parse-front-matter';

describe('parseFrontMatter', (): void => {
  it('reads values, inline lists and block lists', (): void => {
    const parsed: FrontMatter = parseFrontMatter(
      '---\ntitle: "Trip plan"\nTags: [travel, "family"]\naliases:\n  - Holiday\n  - Summer\ncreated: 2024-03-01\n---\n# Body\n',
    );
    expect(parsed.attributes.get('title')).toBe('Trip plan');
    expect(parsed.attributes.get('tags')).toEqual(['travel', 'family']);
    expect(parsed.attributes.get('aliases')).toEqual(['Holiday', 'Summer']);
    expect(parsed.attributes.get('created')).toBe('2024-03-01');
    expect(parsed.body).toBe('# Body\n');
  });

  it('leaves a file without front matter alone', (): void => {
    expect(parseFrontMatter('# Just text\n---\n').body).toBe('# Just text\n---\n');
  });
});
