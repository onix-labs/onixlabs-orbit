import type { UserAgentPreset } from './user-agent-preset';

/**
 * One line of Settings › Browser › Site compatibility: a site, the identity it is given, and
 * whether that is Orbit's own rule or the user's.
 */
export interface UserAgentRuleEntry {
  readonly host: string;
  readonly preset: UserAgentPreset;
  /** What Orbit gives the site out of the box, when it has a built-in rule for it. */
  readonly builtInPreset?: UserAgentPreset | undefined;
  /** Whether the user set this, rather than it being Orbit's built-in rule unchanged. */
  readonly isUserRule: boolean;
}
