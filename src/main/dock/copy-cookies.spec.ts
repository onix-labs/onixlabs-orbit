import type { Cookie, CookiesGetFilter, CookiesSetDetails } from 'electron';
import { describe, expect, it } from 'vitest';

import type { CookieCopyResult } from './cookie-copy-result';
import type { CookieJar } from './cookie-jar';
import type { CookieStore } from './cookie-store';
import { copyCookies } from './copy-cookies';

class FakeCookieJar implements CookieJar {
  public readonly written: Array<CookiesSetDetails> = [];

  public constructor(
    private readonly stored: Array<Cookie>,
    private readonly refuse: (details: CookiesSetDetails) => boolean,
  ) {}

  public async get(_filter: CookiesGetFilter): Promise<Array<Cookie>> {
    return Promise.resolve(this.stored);
  }

  public async set(details: CookiesSetDetails): Promise<void> {
    if (this.refuse(details)) {
      throw new Error('refused');
    }
    this.written.push(details);
    return Promise.resolve();
  }
}

class FakeCookieStore implements CookieStore {
  public readonly cookies: FakeCookieJar;

  public constructor(
    stored: Array<Cookie> = [],
    refuse: (details: CookiesSetDetails) => boolean = (): boolean => false,
  ) {
    this.cookies = new FakeCookieJar(stored, refuse);
  }
}

function cookie(overrides: Partial<Cookie>): Cookie {
  return {
    name: 'SID',
    value: 'secret',
    domain: '.google.com',
    hostOnly: false,
    path: '/',
    secure: true,
    httpOnly: true,
    session: false,
    sameSite: 'no_restriction',
    expirationDate: 2000000000,
    ...overrides,
  };
}

describe('copyCookies', (): void => {
  it('copies a domain cookie with its scope, flags and expiry', async (): Promise<void> => {
    const target: FakeCookieStore = new FakeCookieStore();
    const result: CookieCopyResult = await copyCookies(new FakeCookieStore([cookie({})]), target);
    expect(result).toEqual({ copied: 1, failed: 0 });
    expect(target.cookies.written[0]).toEqual({
      url: 'https://google.com/',
      name: 'SID',
      value: 'secret',
      domain: '.google.com',
      path: '/',
      secure: true,
      httpOnly: true,
      expirationDate: 2000000000,
      sameSite: 'no_restriction',
    });
  });

  it('keeps a host-only cookie host-only', async (): Promise<void> => {
    const target: FakeCookieStore = new FakeCookieStore();
    await copyCookies(new FakeCookieStore([cookie({ domain: 'accounts.google.com', hostOnly: true })]), target);
    expect(target.cookies.written[0]?.url).toBe('https://accounts.google.com/');
    expect(target.cookies.written[0]).not.toHaveProperty('domain');
  });

  it('keeps a session cookie a session cookie, and uses http for one that is not secure', async (): Promise<void> => {
    const target: FakeCookieStore = new FakeCookieStore();
    const { expirationDate: _expiry, ...sessionCookie }: Cookie = cookie({
      secure: false,
      session: true,
      path: '/app',
    });
    await copyCookies(new FakeCookieStore([sessionCookie]), target);
    expect(target.cookies.written[0]?.url).toBe('http://google.com/app');
    expect(target.cookies.written[0]).not.toHaveProperty('expirationDate');
  });

  it('skips cookies the target refuses, and cookies with no domain, and carries on', async (): Promise<void> => {
    const target: FakeCookieStore = new FakeCookieStore(
      [],
      (details: CookiesSetDetails): boolean => details.name === 'bad',
    );
    const result: CookieCopyResult = await copyCookies(
      new FakeCookieStore([cookie({ name: 'bad' }), cookie({ name: 'good' }), cookie({ name: 'lost', domain: '' })]),
      target,
    );
    expect(result).toEqual({ copied: 1, failed: 2 });
    expect(target.cookies.written.map((details: CookiesSetDetails): string | undefined => details.name)).toEqual([
      'good',
    ]);
  });
});
