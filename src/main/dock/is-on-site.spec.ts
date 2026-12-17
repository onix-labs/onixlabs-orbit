import { describe, expect, it } from 'vitest';

import { isOnSite } from './is-on-site';

describe('isOnSite', (): void => {
  it.each([
    ['https://mail.google.com/mail/u/0/#inbox', 'https://mail.google.com/', true],
    ['https://www.notion.so/workspace', 'https://notion.so', true],
    ['https://notion.so/', 'https://www.notion.so/', true],
    ['https://accounts.google.com/signin', 'https://mail.google.com/', false],
    ['https://www.google.com/search?q=notion', 'https://notion.so', false],
    ['about:blank', 'https://notion.so', false],
    ['not an address', 'https://notion.so', false],
  ])('reads %s against %s as %s', (pageUrl: string, homeUrl: string, expected: boolean): void => {
    expect(isOnSite(pageUrl, homeUrl)).toBe(expected);
  });
});
