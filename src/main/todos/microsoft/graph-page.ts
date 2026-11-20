/**
 * One page of a Graph collection or delta.
 */
export interface GraphPage {
  readonly value: ReadonlyArray<unknown>;
  readonly '@odata.nextLink'?: string | undefined;
  readonly '@odata.deltaLink'?: string | undefined;
}
