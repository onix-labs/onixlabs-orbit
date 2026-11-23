import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

import type { SearchScope } from './search-scope';

/**
 * Where a search looks and what narrows it, besides its words.
 */
export interface SearchOptions {
  readonly scope?: SearchScope | undefined;
  readonly filters?: MailSearchFilters | undefined;
}
