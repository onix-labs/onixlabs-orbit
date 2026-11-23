/**
 * One calendar object {@link FakeCalDavServer} keeps.
 */
export interface FakeCalDavObject {
  readonly ics: string;
  readonly etag: string;
  /** The server's change counter when it last changed. */
  readonly changedAt: number;
}
