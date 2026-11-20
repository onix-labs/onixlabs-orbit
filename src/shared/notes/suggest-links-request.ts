/**
 * What has been typed after `[[`, to suggest notes to link to.
 */
export interface SuggestLinksRequest {
  readonly query: string;
  readonly limit?: number | undefined;
}
