/**
 * When a Graph repeat ends, as {@link FakeGraphServer} follows it.
 */
export interface FakeGraphRange {
  readonly type: string;
  readonly numberOfOccurrences?: number | undefined;
  readonly endDate?: string | undefined;
}
