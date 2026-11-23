import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

/**
 * Whether any filter is set.
 * @param filters The filters.
 * @returns Returns `true` when at least one narrows a search.
 */
export function hasFilters(filters: MailSearchFilters | undefined): filters is MailSearchFilters {
  return (
    filters !== undefined &&
    (Boolean(filters.from?.trim()) ||
      Boolean(filters.to?.trim()) ||
      filters.hasAttachment === true ||
      filters.isUnread === true ||
      filters.isFlagged === true ||
      filters.after !== undefined ||
      filters.before !== undefined)
  );
}
