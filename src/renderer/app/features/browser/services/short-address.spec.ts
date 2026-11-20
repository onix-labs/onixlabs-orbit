import { describe, expect, it } from 'vitest';

import { shortAddress } from './short-address';

describe('shortAddress', (): void => {
  it('shows only the host of a web address, without www', (): void => {
    expect(shortAddress('https://www.onixlabs.io/Products/DotNet')).toBe('onixlabs.io');
  });

  it('keeps other subdomains', (): void => {
    expect(shortAddress('https://mail.google.com/mail/u/0/#inbox')).toBe('mail.google.com');
  });

  it('keeps a port, which is part of the site', (): void => {
    expect(shortAddress('http://localhost:4200/settings')).toBe('localhost:4200');
  });

  it.each(['orbit://history', 'about:blank', 'not an address', ''])('shows %s as it is', (url: string): void => {
    expect(shortAddress(url)).toBe(url);
  });
});
