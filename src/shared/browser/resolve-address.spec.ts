import { describe, expect, it } from 'vitest';

import { resolveAddress } from './resolve-address';

const search: string = 'https://duckduckgo.com/?q=%s';

describe('resolveAddress', (): void => {
  it('keeps a full web address', (): void => {
    expect(resolveAddress('https://onixlabs.io/about', search)).toBe('https://onixlabs.io/about');
  });

  it('adds https to something that looks like a host', (): void => {
    expect(resolveAddress('github.com/onix-labs', search)).toBe('https://github.com/onix-labs');
  });

  it('searches for words', (): void => {
    expect(resolveAddress('is a tomato a fruit', search)).toBe('https://duckduckgo.com/?q=is%20a%20tomato%20a%20fruit');
  });

  it('searches for a single word that is not a host', (): void => {
    expect(resolveAddress('tomato', search)).toBe('https://duckduckgo.com/?q=tomato');
  });

  it.each(['file:///etc/passwd', 'javascript:alert(1)', 'chrome://settings'])(
    'never loads %s',
    (input: string): void => {
      expect(resolveAddress(input, search).startsWith('https://duckduckgo.com/')).toBe(true);
    },
  );

  it('allows a local development server', (): void => {
    expect(resolveAddress('localhost:3000', search)).toBe('https://localhost:3000/');
  });
});
