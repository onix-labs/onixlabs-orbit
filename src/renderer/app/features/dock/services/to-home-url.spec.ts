import { describe, expect, it } from 'vitest';

import { toHomeUrl } from './to-home-url';

describe('toHomeUrl', (): void => {
  it('adds https to a bare address', (): void => {
    expect(toHomeUrl(' notion.so ')).toBe('https://notion.so/');
  });

  it('keeps a full web address', (): void => {
    expect(toHomeUrl('http://intranet.example/app')).toBe('http://intranet.example/app');
  });

  it('refuses anything that is not a web page', (): void => {
    for (const input of ['', 'two words', 'file:///etc/passwd', 'javascript:alert(1)', 'localhost']) {
      expect(toHomeUrl(input)).toBeUndefined();
    }
  });
});
