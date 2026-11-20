/**
 * Where Orbit finds an iCloud account's calendars, and so where its app-specific password may go.
 */
export interface CalDavEndpoint {
  /** The CalDAV service's address, where discovery starts. */
  readonly url: string;
  /**
   * A local stand-in for iCloud that the end-to-end tests run. The password then goes only to that
   * server's own origin, never anywhere else.
   */
  readonly isTestServer: boolean;
}
