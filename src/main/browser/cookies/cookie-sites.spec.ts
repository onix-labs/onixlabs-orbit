import { describe, expect, it } from 'vitest';

import { cookieSites, cookieUrl } from './cookie-sites';

describe('cookieSites', (): void => {
  it('groups cookies by the site they belong to, most first', (): void => {
    expect(
      cookieSites([
        { name: 'a', domain: '.news.example.co.uk' },
        { name: 'b', domain: 'www.example.co.uk' },
        { name: 'c', domain: '.tracker.example' },
        { name: 'd', domain: 'alice.github.io' },
        { name: 'e', domain: 'bob.github.io' },
        { name: 'f', domain: '' },
      ]),
    ).toEqual([
      { site: 'example.co.uk', cookies: 2 },
      { site: 'alice.github.io', cookies: 1 },
      { site: 'bob.github.io', cookies: 1 },
      { site: 'tracker.example', cookies: 1 },
    ]);
  });
});

describe('cookieUrl', (): void => {
  it('builds the address a cookie is removed by', (): void => {
    expect(cookieUrl({ name: 'a', domain: '.example.com', path: '/app', secure: true })).toBe(
      'https://example.com/app',
    );
    expect(cookieUrl({ name: 'a', domain: 'example.com' })).toBe('http://example.com/');
    expect(cookieUrl({ name: 'a' })).toBeUndefined();
  });
});
