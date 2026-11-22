/**
 * What Orbit keeps between syncs of one CalDAV calendar, in the calendar's `syncToken` column: the
 * collection's tag (unchanged means nothing to fetch) and its RFC 6578 sync token, when the server
 * offers one.
 */
export interface CalDavSyncState {
  readonly ctag?: string | undefined;
  readonly token?: string | undefined;
}
