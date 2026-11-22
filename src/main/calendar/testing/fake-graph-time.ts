/**
 * A Graph `dateTimeTimeZone`, as {@link FakeGraphServer} reads it.
 */
export interface FakeGraphTime {
  readonly dateTime: string;
  readonly timeZone?: string | undefined;
}
