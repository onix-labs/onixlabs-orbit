import { describe, expect, it } from 'vitest';

import { isSamePage } from './is-same-page';

describe('isSamePage', (): void => {
  it.each([
    ['https://news.example/story', 'https://news.example/story', true],
    ['https://news.example/story/', 'https://news.example/story', true],
    ['https://news.example/story#comments', 'https://news.example/story', true],
    ['https://NEWS.example/', 'https://news.example', true],
    ['https://news.example/story?page=2', 'https://news.example/story?page=2', true],
    ['https://news.example/story?page=2', 'https://news.example/story', false],
    ['https://news.example/Story', 'https://news.example/story', false],
    ['http://news.example/story', 'https://news.example/story', false],
    ['https://news.example/a', 'https://news.example/b', false],
    ['not an address', 'not an address', false],
  ])('reads %s and %s as the same page: %s', (first: string, second: string, expected: boolean): void => {
    expect(isSamePage(first, second)).toBe(expected);
  });
});
