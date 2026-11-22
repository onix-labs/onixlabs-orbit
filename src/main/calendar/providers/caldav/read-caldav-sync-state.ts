import type { CalDavSyncState } from './caldav-sync-state';

/**
 * Reads what {@link writeCalDavSyncState} wrote (`cd1:<ctag>\u0001<token>`). Anything else is
 * taken as a bare collection tag, as Orbit stored before sync tokens.
 * @param text The stored text.
 * @returns Returns the state.
 */
export function readCalDavSyncState(text: string | undefined): CalDavSyncState {
  if (text === undefined) {
    return {};
  }
  const match: RegExpExecArray | null = /^cd1:([^\u0001]*)\u0001(.*)$/s.exec(text);
  if (match === null) {
    return { ctag: text };
  }
  const ctag: string = match[1] ?? '';
  const token: string = match[2] ?? '';
  return { ctag: ctag === '' ? undefined : ctag, token: token === '' ? undefined : token };
}
