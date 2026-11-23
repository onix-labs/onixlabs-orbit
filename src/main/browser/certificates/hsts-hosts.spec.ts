import { describe, expect, it } from 'vitest';

import { HstsHosts } from './hsts-hosts';

describe('HstsHosts', (): void => {
  it('knows a site that asked, until its request lapses', (): void => {
    let time: number = 0;
    const hsts: HstsHosts = new HstsHosts((): number => time);
    hsts.seen('Example.com', 'max-age=60');
    expect(hsts.isSecureOnly('example.com')).toBe(true);
    expect(hsts.isSecureOnly('www.example.com')).toBe(false);
    time = 61_000;
    expect(hsts.isSecureOnly('example.com')).toBe(false);
  });

  it('covers subdomains when asked to', (): void => {
    const hsts: HstsHosts = new HstsHosts((): number => 0);
    hsts.seen('example.com', 'max-age=60; includeSubDomains; preload');
    expect(hsts.isSecureOnly('a.b.example.com')).toBe(true);
    expect(hsts.isSecureOnly('notexample.com')).toBe(false);
  });

  it('forgets a site that sends max-age=0', (): void => {
    const hsts: HstsHosts = new HstsHosts((): number => 0);
    hsts.seen('example.com', 'max-age=60');
    hsts.seen('example.com', 'max-age=0');
    expect(hsts.isSecureOnly('example.com')).toBe(false);
  });

  it('treats secure-only top-level domains as secure-only', (): void => {
    const hsts: HstsHosts = new HstsHosts();
    expect(hsts.isSecureOnly('anything.dev')).toBe(true);
    expect(hsts.isSecureOnly('my.app.')).toBe(true);
    expect(hsts.isSecureOnly('router.home')).toBe(false);
  });

  it('ignores headers it can’t read', (): void => {
    const hsts: HstsHosts = new HstsHosts((): number => 0);
    expect(hsts.seen('example.com', 'includeSubDomains')).toBeUndefined();
    expect(hsts.seen('example.com', 'max-age=abc')).toBeUndefined();
    expect(hsts.isSecureOnly('example.com')).toBe(false);
  });
});
