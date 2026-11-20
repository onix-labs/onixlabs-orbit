import type { GmailLabelDto } from './gmail-label-dto';

/**
 * The answer of `labels.list`.
 */
export interface GmailLabelListDto {
  readonly labels?: ReadonlyArray<GmailLabelDto> | undefined;
}
