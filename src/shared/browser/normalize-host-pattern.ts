/**
 * Puts a site's host pattern in the one form rules are kept and matched in: trimmed, lower case,
 * without a trailing dot.
 * @param pattern The pattern as typed, such as ` *.Example.com `.
 * @returns Returns it normalised, such as `*.example.com`.
 */
export function normalizeHostPattern(pattern: string): string {
  return pattern.trim().toLowerCase().replace(/\.$/, '');
}
