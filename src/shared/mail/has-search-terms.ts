import type { SearchMailRequest } from './search-mail-request';

/**
 * Whether a search asks for anything: words, or at least one filter.
 * @param request The search.
 * @returns Returns `true` when it does.
 */
export function hasSearchTerms(request: SearchMailRequest): boolean {
  const filters: SearchMailRequest['filters'] = request.filters;
  return (
    request.query.trim() !== '' ||
    (filters !== undefined &&
      (Boolean(filters.from?.trim()) ||
        Boolean(filters.to?.trim()) ||
        filters.hasAttachment === true ||
        filters.isUnread === true ||
        filters.isFlagged === true ||
        filters.after !== undefined ||
        filters.before !== undefined))
  );
}
