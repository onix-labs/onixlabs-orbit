import { describe, expect, it } from 'vitest';

import { siteOf } from './site-of';
import { isThirdParty, withoutCookies, withoutSetCookies } from './third-party-cookie-headers';

describe('siteOf', (): void => {
  it('is the registrable domain, public suffixes and all', (): void => {
    expect(siteOf('https://news.bbc.co.uk/sport')).toBe('bbc.co.uk');
    expect(siteOf('https://www.example.com/')).toBe('example.com');
    expect(siteOf('http://127.0.0.1:8080/')).toBe('127.0.0.1');
    expect(siteOf('file:///etc/passwd')).toBeUndefined();
  });
});

describe('isThirdParty', (): void => {
  it('tells another site’s requests from the page’s own', (): void => {
    expect(isThirdParty('https://ads.tracker.example/p.gif', 'https://news.example/', 'image')).toBe(true);
    expect(isThirdParty('https://cdn.news.example/app.js', 'https://www.news.example/', 'script')).toBe(false);
    // A site can't escape by sharing a public suffix.
    expect(isThirdParty('https://evil.github.io/x', 'https://good.github.io/', 'subFrame')).toBe(true);
  });

  it('never counts the page’s own document', (): void => {
    expect(isThirdParty('https://other.example/', 'https://news.example/', 'mainFrame')).toBe(false);
  });
});

describe('cookie headers', (): void => {
  it('takes a request’s cookies out, whatever their case', (): void => {
    expect(withoutCookies({ Cookie: 'a=1', cookie: 'b=2', Accept: '*/*' })).toEqual({ Accept: '*/*' });
  });

  it('takes the cookies a response sets out, and leaves a response that sets none alone', (): void => {
    expect(withoutSetCookies({ 'Set-Cookie': ['a=1'], 'content-type': ['text/html'] })).toEqual({
      'content-type': ['text/html'],
    });
    expect(withoutSetCookies({ 'content-type': ['text/html'] })).toBeUndefined();
  });
});
