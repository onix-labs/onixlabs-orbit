import { describe, expect, it } from 'vitest';

import type { BrowserIdentity } from './browser-identity';
import { defaultUserAgentOverrides } from './default-user-agent-overrides';
import { UserAgentPolicy } from './user-agent-policy';
import { UserAgentPreset } from './user-agent-preset';

const orbit: BrowserIdentity = {
  userAgent: 'Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36 Orbit/0.1.0',
  clientHints: {
    'Sec-CH-UA': '"Chromium";v="140", "Orbit";v="0"',
    'Sec-CH-UA-Mobile': '?0',
    'Sec-CH-UA-Platform': '"macOS"',
  },
};
const chromium: BrowserIdentity = {
  userAgent: 'Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36',
  clientHints: { 'Sec-CH-UA': '"Chromium";v="140"', 'Sec-CH-UA-Mobile': '?0', 'Sec-CH-UA-Platform': '"macOS"' },
};
const identities: Readonly<Record<UserAgentPreset, BrowserIdentity>> = {
  [UserAgentPreset.Orbit]: orbit,
  [UserAgentPreset.Chromium]: chromium,
};

describe('UserAgentPolicy', (): void => {
  const policy: UserAgentPolicy = new UserAgentPolicy(identities, [
    ...defaultUserAgentOverrides,
    { host: '*.legacy.example', preset: UserAgentPreset.Chromium },
  ]);

  it('names Orbit honestly by default, as Google sign-in needs', (): void => {
    expect(policy.identityFor('https://accounts.google.com/')).toBe(orbit);
  });

  it('gives WhatsApp the plain Chromium identity out of the box', (): void => {
    expect(policy.identityFor('https://web.whatsapp.com/')).toBe(chromium);
    expect(policy.userAgentFor('https://web.whatsapp.com/')).not.toContain('Orbit');
  });

  it('covers subdomains of a wildcard override, and the domain itself', (): void => {
    expect(policy.identityFor('https://app.legacy.example/')).toBe(chromium);
    expect(policy.identityFor('https://legacy.example/')).toBe(chromium);
    expect(policy.identityFor('https://notlegacy.example/')).toBe(orbit);
  });

  it('uses Orbit’s identity for anything that is not a web address', (): void => {
    expect(policy.identityFor('about:blank')).toBe(orbit);
  });
});
