import { describe, expect, it } from 'vitest';

import { parseTitleCount } from './parse-title-count';

describe('parseTitleCount', (): void => {
  it.each([
    ['(3) WhatsApp', 3],
    ['Inbox (12) - ada@example.com - Gmail', 12],
    ['(99+) Slack', 99],
    ['WhatsApp', 0],
    ['Notion (beta)', 0],
    ['', 0],
  ])('reads %s as %d', (title: string, count: number): void => {
    expect(parseTitleCount(title)).toBe(count);
  });
});
