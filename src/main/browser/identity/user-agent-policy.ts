import { hostOf } from '../host-of';
import type { BrowserIdentity } from './browser-identity';
import type { UserAgentOverride } from './user-agent-override';
import { UserAgentPreset } from './user-agent-preset';
import { UserAgentSource } from './user-agent-source';

/**
 * Decides what identity a page is given. Ported from Neo: Orbit names itself everywhere, as Google's
 * sign-in requires, except on the sites in the overrides, which only accept browsers they know.
 */
export class UserAgentPolicy extends UserAgentSource {
  public constructor(
    private readonly identities: Readonly<Record<UserAgentPreset, BrowserIdentity>>,
    private readonly overrides: ReadonlyArray<UserAgentOverride>,
  ) {
    super();
  }

  /** Orbit's own identity, for every site without an override. */
  public get default(): BrowserIdentity {
    return this.identities[UserAgentPreset.Orbit];
  }

  public identityFor(url: string): BrowserIdentity {
    const host: string | undefined = hostOf(url);
    if (host === undefined) {
      return this.default;
    }
    const override: UserAgentOverride | undefined = this.overrides.find((candidate: UserAgentOverride): boolean =>
      this.matches(candidate.host, host),
    );
    return this.identities[override?.preset ?? UserAgentPreset.Orbit];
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
