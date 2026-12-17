import type { GmailFilterDto } from './gmail-filter-dto';

/**
 * Gmail's answer to listing filters; `filter` is missing when there are none.
 */
export interface GmailFilterListDto {
  readonly filter?: ReadonlyArray<GmailFilterDto> | undefined;
}
