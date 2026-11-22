/**
 * One change {@link FakeGraphServer} remembers for its delta query.
 */
export interface FakeGraphChange {
  /** The server's change counter when it happened. */
  readonly at: number;
  /** The event, series or occurrence. */
  readonly id: string;
  readonly isRemoval: boolean;
}
