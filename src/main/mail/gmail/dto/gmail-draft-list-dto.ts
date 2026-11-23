import type { GmailDraftDto } from './gmail-draft-dto';

/**
 * The answer of `drafts.list`.
 */
export interface GmailDraftListDto {
  readonly drafts?: ReadonlyArray<GmailDraftDto> | undefined;
  readonly nextPageToken?: string | undefined;
}
