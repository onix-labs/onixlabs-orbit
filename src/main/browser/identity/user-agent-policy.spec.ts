import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import { describe, expect, it } from 'vitest';

import type { UserAgentParts } from '../user-agent-parts';
import type { BrowserIdentity } from './browser-identity';
import { composeBrowserIdentities } from './compose-browser-identities';
import { defaultUserAgentOverrides } from './default-user-agent-overrides';
import { effectiveUserAgentRules } from './effective-user-agent-rules';
import { UserAgentPolicy } from './user-agent-policy';

const parts: UserAgentParts = {
  chromiumVersion: '140.0.7339.80',
  platform: 'darwin',
  brandName: 'Orbit',
  brandVersion: '0.1.0',
};
const identities: Readonly<Record<UserAgentPreset, BrowserIdentity>> = composeBrowserIdentities(parts);

describe('UserAgentPolicy', (): void => {
  let user: ReadonlyArray<UserAgentRule> = [{ host: '*.legacy.example', preset: UserAgentPreset.Chromium }];
  const policy: UserAgentPolicy = new UserAgentPolicy(identities, (): ReadonlyArray<UserAgentRule> =>
    effectiveUserAgentRules(defaultUserAgentOverrides, user),
  );

  it('names Orbit honestly by default, as Google sign-in needs', (): void => {
    expect(policy.identityFor('https://accounts.google.com/')).toBe(identities[UserAgentPreset.Orbit]);
    expect(policy.userAgentFor('https://accounts.google.com/')).toContain('Orbit/0.1.0');
  });

  it('gives WhatsApp the plain Chromium identity out of the box', (): void => {
    expect(policy.identityFor('https://web.whatsapp.com/')).toBe(identities[UserAgentPreset.Chromium]);
    expect(policy.userAgentFor('https://web.whatsapp.com/')).not.toContain('Orbit');
  });

  it('covers subdomains of a wildcard rule, and the domain itself', (): void => {
    expect(policy.identityFor('https://app.legacy.example/')).toBe(identities[UserAgentPreset.Chromium]);
    expect(policy.identityFor('https://legacy.example/')).toBe(identities[UserAgentPreset.Chromium]);
    expect(policy.identityFor('https://notlegacy.example/')).toBe(identities[UserAgentPreset.Orbit]);
  });

  it('follows the user’s rules as they change, over the built-in ones', (): void => {
    user = [{ host: 'web.whatsapp.com', preset: UserAgentPreset.Safari }];
    expect(policy.identityFor('https://web.whatsapp.com/')).toBe(identities[UserAgentPreset.Safari]);
    user = [{ host: 'web.whatsapp.com', preset: UserAgentPreset.Orbit }];
    expect(policy.identityFor('https://web.whatsapp.com/')).toBe(identities[UserAgentPreset.Orbit]);
  });

  it('uses Orbit’s identity for anything that is not a web address', (): void => {
    expect(policy.identityFor('about:blank')).toBe(identities[UserAgentPreset.Orbit]);
  });
});

describe('composeBrowserIdentities', (): void => {
  it('gives Chrome Chrome’s brand, and Safari no client hints', (): void => {
    expect(identities[UserAgentPreset.Chrome].clientHints?.['Sec-CH-UA']).toContain('"Google Chrome";v="140"');
    expect(identities[UserAgentPreset.Chrome].userAgent).toBe(identities[UserAgentPreset.Chromium].userAgent);
    expect(identities[UserAgentPreset.Safari].userAgent).toContain('Version/18.0 Safari/605.1.15');
    expect(identities[UserAgentPreset.Safari].clientHints).toBeUndefined();
  });
});
