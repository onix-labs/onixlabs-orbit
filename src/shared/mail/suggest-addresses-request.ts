/**
 * What the user has typed in an address field, to suggest people for.
 */
export interface SuggestAddressesRequest {
  readonly query: string;
  readonly limit: number;
}
