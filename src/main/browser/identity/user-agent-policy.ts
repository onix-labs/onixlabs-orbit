import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';

import { hostOf } from '../host-of';
import type { BrowserIdentity } from './browser-identity';
import { UserAgentSource } from './user-agent-source';

/**
 * Decides what identity a page is given. Ported from Neo: Orbit names itself everywhere, as Google's
 * sign-in requires, except on the sites in the rules, which only accept browsers they know. The
 * rules are read at every decision, so a change in Settings reaches the next request.
 */
export class UserAgentPolicy extends UserAgentSource {
  /**
   * @param identities Each preset's identity.
   * @param rules The rules in the order they are tried (see `effectiveUserAgentRules`).
   */
  public constructor(
    private readonly identities: Readonly<Record<UserAgentPreset, BrowserIdentity>>,
    private readonly rules: () => ReadonlyArray<UserAgentRule>,
  ) {
    super();
  }

  /** Orbit's own identity, for every site without a rule. */
  public get default(): BrowserIdentity {
    return this.identities[UserAgentPreset.Orbit];
  }

  public identityFor(url: string): BrowserIdentity {
    const host: string | undefined = hostOf(url);
    if (host === undefined) {
      return this.default;
    }
    const rule: UserAgentRule | undefined = this.rules().find((candidate: UserAgentRule): boolean =>
      this.matches(candidate.host, host),
    );
    return rule === undefined ? this.default : this.identities[rule.preset];
  }

  public userAgentFor(url: string): string {
    return this.identityFor(url).userAgent;
  }

  private matches(pattern: string, host: string): boolean {
    const normalized: string = pattern.trim().toLowerCase();
    if (!normalized.startsWith('*.')) {
      return host === normalized;
    }
    const domain: string = normalized.slice(2);
    return host === domain || host.endsWith(`.${domain}`);
  }
}
