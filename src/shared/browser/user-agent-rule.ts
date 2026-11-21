import type { UserAgentPreset } from './user-agent-preset';

/**
 * A site that is given another User-Agent. The host may start with `*.` to cover the domain and
 * its subdomains.
 */
export interface UserAgentRule {
  readonly host: string;
  readonly preset: UserAgentPreset;
}
