import type { AccountId } from '../accounts/account-id';
import type { MailFolderRef } from './mail-folder-ref';
import type { MailSearchFilters } from './mail-search-filters';

/**
 * A search: of the mail Orbit keeps on the computer, or of the accounts themselves. It has words,
 * filters, or both.
 */
export interface SearchMailRequest {
  readonly query: string;
  /** One account; left out for every account. */
  readonly accountId?: AccountId | undefined;
  readonly limit: number;
  /** One folder; left out for every folder. */
  readonly folder?: MailFolderRef | undefined;
  readonly filters?: MailSearchFilters | undefined;
}
