/**
 * Whether a token endpoint's list of granted scopes includes one. Microsoft names Graph's scopes
 * with or without the resource in front (`https://graph.microsoft.com/MailboxSettings.ReadWrite`),
 * and in any case, so only the last part is compared, ignoring case. Google names its scopes in
 * full (`https://www.googleapis.com/auth/gmail.settings.basic`), which compares the same way.
 * @param granted The scopes granted, separated by spaces.
 * @param scope The scope asked about, such as `MailboxSettings.ReadWrite`.
 * @returns Returns `true` when it was granted.
 */
export function hasGrantedScope(granted: string, scope: string): boolean {
  const wanted: string = lastPartOf(scope);
  return granted
    .split(/\s+/)
    .some(
      (each: string): boolean =>
        each.toLowerCase() === scope.toLowerCase() || (wanted !== '' && lastPartOf(each) === wanted),
    );
}

function lastPartOf(scope: string): string {
  return (scope.split('/').pop() ?? '').toLowerCase();
}
