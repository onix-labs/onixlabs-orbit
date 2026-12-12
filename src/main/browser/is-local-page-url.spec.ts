import { describe, expect, it } from 'vitest';

import { isLocalPageUrl } from './is-local-page-url';

describe('isLocalPageUrl', (): void => {
  it('takes a web page on this computer’s disk', (): void => {
    expect(isLocalPageUrl('file:///Users/me/Desktop/page.html')).toBe(true);
    expect(isLocalPageUrl('file:///Users/me/Old%20Site/INDEX.HTM')).toBe(true);
    expect(isLocalPageUrl('file:///Users/me/page.html#part-two')).toBe(true);
  });

  it('refuses any other file', (): void => {
    for (const url of [
      'file:///etc/passwd',
      'file:///Users/me/',
      'file:///Applications/Calculator.app',
      'file:///Users/me/page.html/',
      'file:///Users/me/page.html.command',
    ]) {
      expect(isLocalPageUrl(url)).toBe(false);
    }
  });

  it('refuses a page on another computer’s share, or with a query', (): void => {
    expect(isLocalPageUrl('file://attacker.example/share/page.html')).toBe(false);
    expect(isLocalPageUrl('file:///Users/me/page.html?x=1')).toBe(false);
  });

  it('refuses web addresses and other schemes, which have checks of their own', (): void => {
    for (const url of [
      'https://example.com/page.html',
      'view-source:file:///Users/me/page.html',
      'javascript:alert(1)//.html',
      'data:text/html,page.html',
      'not a link.html',
    ]) {
      expect(isLocalPageUrl(url)).toBe(false);
    }
  });

  it('refuses an address longer than any real one', (): void => {
    expect(isLocalPageUrl(`file:///Users/me/${'a'.repeat(10_000)}.html`)).toBe(false);
  });
});
