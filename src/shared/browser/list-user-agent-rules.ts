import type { UserAgentRule } from './user-agent-rule';
import type { UserAgentRuleEntry } from './user-agent-rule-entry';

/**
 * The lines of Settings › Browser › Site compatibility: Orbit's built-in rules first (as the user
 * changed them, if they did), then the user's own.
 * @param builtIn Orbit's built-in rules.
 * @param user The user's rules.
 * @returns Returns the lines.
 */
export function listUserAgentRules(
  builtIn: ReadonlyArray<UserAgentRule>,
  user: ReadonlyArray<UserAgentRule>,
): ReadonlyArray<UserAgentRuleEntry> {
  const builtInHosts: ReadonlySet<string> = new Set<string>(builtIn.map((rule: UserAgentRule): string => rule.host));
  const builtInLines: ReadonlyArray<UserAgentRuleEntry> = builtIn.map((rule: UserAgentRule): UserAgentRuleEntry => {
    const changed: UserAgentRule | undefined = user.find(
      (candidate: UserAgentRule): boolean => candidate.host === rule.host,
    );
    return {
      host: rule.host,
      preset: changed?.preset ?? rule.preset,
      builtInPreset: rule.preset,
      isUserRule: changed !== undefined,
    };
  });
  const userLines: ReadonlyArray<UserAgentRuleEntry> = user
    .filter((rule: UserAgentRule): boolean => !builtInHosts.has(rule.host))
    .map((rule: UserAgentRule): UserAgentRuleEntry => ({ ...rule, builtInPreset: undefined, isUserRule: true }));
  return [...builtInLines, ...userLines];
}
