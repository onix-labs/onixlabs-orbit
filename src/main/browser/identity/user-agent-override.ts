import type { UserAgentPreset } from './user-agent-preset';

/**
 * A site that is given another User-Agent. The host may start with `*.` to cover its subdomains.
 */
export interface UserAgentOverride {
  readonly host: string;
  readonly preset: UserAgentPreset;
}
