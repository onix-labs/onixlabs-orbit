import { UserAgentPreset } from '@shared/browser/user-agent-preset';

import { composeClientHints } from '../compose-client-hints';
import { composeUserAgent } from '../compose-user-agent';
import type { UserAgentParts } from '../user-agent-parts';
import type { BrowserIdentity } from './browser-identity';
import { safariUserAgent } from './safari-user-agent';

/**
 * Every identity a site can be given, each with the client hints that agree with it: Orbit's
 * honest one; Chromium's without Orbit's brand; Chrome's, which is the same User-Agent (the engine
 * really is Chromium) with Chrome's brand in the hints; and Safari's, which sends no hints. A page's
 * scripts still see Chromium's `navigator.userAgentData`, which Orbit can't change.
 * @param parts What Orbit's User-Agent is built from.
 * @returns Returns the identities.
 */
export function composeBrowserIdentities(parts: UserAgentParts): Readonly<Record<UserAgentPreset, BrowserIdentity>> {
  const chromium: string = composeUserAgent(parts, false);
  return {
    [UserAgentPreset.Orbit]: { userAgent: composeUserAgent(parts), clientHints: composeClientHints(parts) },
    [UserAgentPreset.Chromium]: { userAgent: chromium, clientHints: composeClientHints(parts, false) },
    [UserAgentPreset.Chrome]: {
      userAgent: chromium,
      clientHints: composeClientHints({ ...parts, brandName: 'Google Chrome', brandVersion: parts.chromiumVersion }),
    },
    [UserAgentPreset.Safari]: { userAgent: safariUserAgent, clientHints: undefined },
  };
}
