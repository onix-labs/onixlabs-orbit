/**
 * A Google start or end, as {@link FakeGoogleServer} reads it.
 */
export interface FakeGoogleTimeInput {
  readonly dateTime?: string | undefined;
  readonly date?: string | undefined;
  readonly timeZone?: string | undefined;
}
