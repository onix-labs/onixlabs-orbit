import { describe, expect, it } from 'vitest';

import { CookiePolicy } from './cookie-policy';

describe('CookiePolicy', (): void => {
  it('holds back other sites’ cookies while blocking is on', (): void => {
    const policy: CookiePolicy = new CookiePolicy(
      (): boolean => true,
      (): boolean => false,
    );
    expect(policy.blocks('https://tracker.example/p.gif', 'https://news.example/', 'image')).toBe(true);
    expect(policy.blocks('https://news.example/api', 'https://news.example/', 'xhr')).toBe(false);
    expect(policy.blocks('https://other.example/', 'https://news.example/', 'mainFrame')).toBe(false);
  });

  it('lets them through when blocking is off, or on a site made an exception', (): void => {
    expect(
      new CookiePolicy(
        (): boolean => false,
        (): boolean => false,
      ).blocks('https://tracker.example/p.gif', 'https://news.example/', 'image'),
    ).toBe(false);
    const policy: CookiePolicy = new CookiePolicy(
      (): boolean => true,
      (host: string): boolean => host === 'shop.example',
    );
    expect(policy.blocks('https://pay.example/frame', 'https://shop.example/checkout', 'subFrame')).toBe(false);
    expect(policy.blocks('https://pay.example/frame', 'https://news.example/', 'subFrame')).toBe(true);
  });
});
