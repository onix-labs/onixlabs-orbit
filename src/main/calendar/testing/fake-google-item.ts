/**
 * One event as {@link FakeGoogleServer} keeps it: every property a client set (a PATCH merges into
 * them, as Google's does), and when it last changed, for sync tokens.
 */
export interface FakeGoogleItem {
  readonly id: string;
  readonly version: number;
  /** The server's change counter when the event last changed. */
  readonly changedAt: number;
  readonly fields: Readonly<Record<string, unknown>>;
}
