/**
 * Gmail's `FilterCriteria`: what a filter matches.
 */
export interface GmailFilterCriteriaDto {
  readonly from?: string | undefined;
  readonly to?: string | undefined;
  readonly subject?: string | undefined;
  readonly query?: string | undefined;
  readonly negatedQuery?: string | undefined;
  readonly hasAttachment?: boolean | undefined;
  readonly excludeChats?: boolean | undefined;
  readonly size?: number | undefined;
  readonly sizeComparison?: string | undefined;
}
