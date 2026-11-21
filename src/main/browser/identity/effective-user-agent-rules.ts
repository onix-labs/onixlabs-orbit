import type { UserAgentRule } from '@shared/browser/user-agent-rule';

/**
 * The rules that decide each site's identity: the user's, then Orbit's built-in ones the user has
 * not replaced.
 * @param builtIn Orbit's built-in rules.
 * @param user The user's rules.
 * @returns Returns the rules in the order they are tried.
 */
export function effectiveUserAgentRules(
  builtIn: ReadonlyArray<UserAgentRule>,
  user: ReadonlyArray<UserAgentRule>,
): ReadonlyArray<UserAgentRule> {
  const replaced: ReadonlySet<string> = new Set<string>(user.map((rule: UserAgentRule): string => rule.host));
  return [...user, ...builtIn.filter((rule: UserAgentRule): boolean => !replaced.has(rule.host))];
}
