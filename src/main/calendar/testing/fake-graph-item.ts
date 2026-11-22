/**
 * One event as {@link FakeGraphServer} keeps it: every property a client set, as Graph merges a
 * PATCH into what it has, so a test can see whether anything Orbit doesn't know was wiped.
 */
export interface FakeGraphItem {
  readonly id: string;
  readonly version: number;
  readonly fields: Readonly<Record<string, unknown>>;
}
