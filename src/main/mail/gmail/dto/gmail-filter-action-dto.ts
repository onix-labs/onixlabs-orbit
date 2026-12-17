/**
 * Gmail's `FilterAction`: the labels a filter adds and removes, and where it forwards.
 */
export interface GmailFilterActionDto {
  readonly addLabelIds?: ReadonlyArray<string> | undefined;
  readonly removeLabelIds?: ReadonlyArray<string> | undefined;
  readonly forward?: string | undefined;
}
