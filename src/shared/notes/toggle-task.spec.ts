import { describe, expect, it } from 'vitest';

import { toggleTask } from './toggle-task';

describe('toggleTask', (): void => {
  const body: string = '- [ ] One\n```\n- [ ] Code\n```\n> 2. [x] Two\n* [ ] Three';

  it('ticks the item at the index, skipping code', (): void => {
    expect(toggleTask(body, 0)).toBe('- [x] One\n```\n- [ ] Code\n```\n> 2. [x] Two\n* [ ] Three');
    expect(toggleTask(body, 2)).toBe('- [ ] One\n```\n- [ ] Code\n```\n> 2. [x] Two\n* [x] Three');
  });

  it('unticks a ticked item', (): void => {
    expect(toggleTask(body, 1)).toContain('> 2. [ ] Two');
  });

  it('leaves the note alone for an index past the end', (): void => {
    expect(toggleTask(body, 9)).toBe(body);
  });
});
