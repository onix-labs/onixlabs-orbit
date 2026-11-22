/**
 * A Graph repeat's pattern, as {@link FakeGraphServer} follows it: `daily` or `weekly`, every
 * `interval`.
 */
export interface FakeGraphPattern {
  readonly type: string;
  readonly interval: number;
}
