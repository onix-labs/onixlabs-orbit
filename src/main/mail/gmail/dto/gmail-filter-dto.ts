import type { GmailFilterActionDto } from './gmail-filter-action-dto';
import type { GmailFilterCriteriaDto } from './gmail-filter-criteria-dto';

/**
 * Gmail's `Filter`.
 */
export interface GmailFilterDto {
  readonly id?: string | undefined;
  readonly criteria?: GmailFilterCriteriaDto | undefined;
  readonly action?: GmailFilterActionDto | undefined;
}
