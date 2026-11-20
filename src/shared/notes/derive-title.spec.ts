import { describe, expect, it } from 'vitest';

import { deriveTitle } from './derive-title';

describe('deriveTitle', (): void => {
  it('keeps a typed title', (): void => {
    expect(deriveTitle('  Plan  ', '# Other')).toBe('Plan');
  });

  it('takes the first heading when no title was typed', (): void => {
    expect(deriveTitle('', 'Some intro\n\n## The **real** title ##\nText')).toBe('The real title');
  });

  it('falls back to the first line without its Markdown', (): void => {
    expect(deriveTitle('', '```\n\n- [ ] Buy [milk](https://shop.example)')).toBe('Buy milk');
  });

  it('calls an empty note Untitled', (): void => {
    expect(deriveTitle('', '\n\n')).toBe('Untitled');
  });

  it('clips a long first line', (): void => {
    expect(deriveTitle('', 'word '.repeat(60)).length).toBeLessThanOrEqual(120);
  });
});
