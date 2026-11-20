import { describe, expect, it } from 'vitest';

import { ExternalUrlPolicy } from './external-url-policy';

describe('ExternalUrlPolicy', (): void => {
  const policy: ExternalUrlPolicy = new ExternalUrlPolicy();

  it('allows an HTTPS address', (): void => {
    expect(policy.isAllowed('https://onixlabs.io/')).toBe(true);
  });

  it.each(['http://example.com/', 'file:///etc/passwd', 'smb://server/share', 'javascript:alert(1)', 'nonsense'])(
    'refuses %s',
    (url: string): void => {
      expect(policy.isAllowed(url)).toBe(false);
    },
  );

  it('refuses an address carrying credentials', (): void => {
    expect(policy.isAllowed('https://user:pass@example.com/')).toBe(false);
  });
});
