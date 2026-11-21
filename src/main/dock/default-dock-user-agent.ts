import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import { DockUserAgent } from '@shared/dock/dock-user-agent';

import { defaultUserAgentOverrides } from '../browser/identity/default-user-agent-overrides';

/**
 * The identity a newly docked app starts with: the one Orbit's built-in site rules give its home
 * page's site, so an app docked for a site that refuses Orbit (WhatsApp) works from the start.
 * Other sites get Orbit's own. A docked app's identity covers every site it visits, so Chromium's
 * plain identity, which a dock app can't pick, maps to Chrome's (the same User-Agent).
 * @param homeUrl The app's home page.
 * @param rules The built-in site rules.
 * @returns Returns the identity.
 */
export function defaultDockUserAgent(
  homeUrl: string,
  rules: ReadonlyArray<UserAgentRule> = defaultUserAgentOverrides,
): DockUserAgent {
  let host: string;
  try {
    host = new URL(homeUrl).hostname.toLowerCase();
  } catch {
    return DockUserAgent.Orbit;
  }
  const rule: UserAgentRule | undefined = rules.find((candidate: UserAgentRule): boolean =>
    candidate.host.startsWith('*.')
      ? host === candidate.host.slice(2) || host.endsWith(candidate.host.slice(1))
      : host === candidate.host,
  );
  switch (rule?.preset) {
    case UserAgentPreset.Chromium:
    case UserAgentPreset.Chrome:
      return DockUserAgent.Chrome;
    case UserAgentPreset.Safari:
      return DockUserAgent.Safari;
    case UserAgentPreset.Orbit:
    case undefined:
      return DockUserAgent.Orbit;
  }
}
