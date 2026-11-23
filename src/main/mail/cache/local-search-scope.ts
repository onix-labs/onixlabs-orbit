import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

/**
 * Where a search of the mail kept here looks, and what narrows it.
 */
export interface LocalSearchScope {
  readonly folder?: MailFolderRef | undefined;
  readonly filters?: MailSearchFilters | undefined;
}
