import { describe, expect, it } from 'vitest';

import { isHostPattern } from './is-host-pattern';
import { normalizeHostPattern } from './normalize-host-pattern';

describe('isHostPattern', (): void => {
  it('accepts a host, or a domain with its subdomains', (): void => {
    expect(isHostPattern('web.whatsapp.com')).toBe(true);
    expect(isHostPattern('*.example.com')).toBe(true);
    expect(isHostPattern(' Example.COM. ')).toBe(true);
    expect(isHostPattern('127.0.0.1')).toBe(true);
    expect(isHostPattern('localhost')).toBe(true);
  });

  it('refuses addresses, ports, paths and other wildcards', (): void => {
    for (const text of [
      'https://example.com',
      'example.com:8080',
      'example.com/a',
      '*',
      '*.',
      'a.*.com',
      '-a.com',
      '',
    ]) {
      expect(isHostPattern(text)).toBe(false);
    }
  });

  it('keeps patterns in one form', (): void => {
    expect(normalizeHostPattern(' *.Example.com. ')).toBe('*.example.com');
  });
});
