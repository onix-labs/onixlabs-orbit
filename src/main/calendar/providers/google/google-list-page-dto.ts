/**
 * One page of a Google list (the calendar list), its entries checked one by one.
 */
export interface GoogleListPageDto {
  readonly items?: ReadonlyArray<unknown> | null | undefined;
  readonly nextPageToken?: string | null | undefined;
}
