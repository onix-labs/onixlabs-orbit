/**
 * Whether a token endpoint's list of granted scopes includes one. Microsoft names Graph's scopes
 * with or without the resource in front (`https://graph.microsoft.com/MailboxSettings.ReadWrite`),
 * and in any case, so only the last part is compared, ignoring case.
 * @param granted The scopes granted, separated by spaces.
 * @param scope The scope asked about, such as `MailboxSettings.ReadWrite`.
 * @returns Returns `true` when it was granted.
 */
export function hasGrantedScope(granted: string, scope: string): boolean {
  const wanted: string = scope.toLowerCase();
  return granted.split(/\s+/).some((each: string): boolean => (each.split('/').pop() ?? '').toLowerCase() === wanted);
}
