import { describe, expect, it } from 'vitest';

import { previewOf } from './preview-of';

describe('previewOf', (): void => {
  it('drops the title line and the Markdown', (): void => {
    expect(previewOf('Trip', '# Trip\n\n- [x] **Book** the [train](https://t.example)\n> Pack light')).toBe(
      'Book the train Pack light',
    );
  });

  it('shows wiki links by their label', (): void => {
    expect(previewOf('A', 'See [[Budget|the budget]] and [[Plan]]')).toBe('See the budget and Plan');
  });
});
