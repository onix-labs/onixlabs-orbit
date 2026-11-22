/**
 * One page of a Graph collection.
 */
export interface GraphPageDto {
  readonly value: ReadonlyArray<unknown>;
  readonly '@odata.nextLink'?: string | null | undefined;
  readonly '@odata.deltaLink'?: string | null | undefined;
}
