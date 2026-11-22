/**
 * What a run of Graph delta pages gave: the items, and the link for next time.
 */
export interface GraphDeltaPage {
  readonly items: ReadonlyArray<unknown>;
  readonly deltaLink?: string | undefined;
}
