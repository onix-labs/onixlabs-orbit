import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

// Inside a KQL phrase only a quote or backslash could end it early; they go. The whole `$search`
// value is itself quoted, so its own quotes are escaped as Graph asks (`\"`).
function phrase(term: string): string {
  return `\\"${term.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim()}\\"`;
}

/**
 * Turns a search into Microsoft Graph's `$search` value (KQL): each word a quoted phrase, so KQL
 * typed in it (`AND`, `OR`, `NOT`, `from:`, `*`, brackets) is just text, and each filter Graph's
 * search can take as its own property. Graph can't search for unread or flagged mail, so those
 * filters are applied to what it finds.
 * @param query What the user typed.
 * @param filters The filters chosen.
 * @returns Returns the `$search` value, quotes and all, before URL-encoding.
 */
export function buildGraphSearch(query: string, filters: MailSearchFilters | undefined): string {
  const parts: Array<string> = query
    .split(/\s+/)
    .filter((word: string): boolean => word.replace(/["\\]/g, '') !== '')
    .map(phrase);
  if (filters?.from !== undefined && filters.from.trim() !== '') {
    parts.push(`from:${phrase(filters.from)}`);
  }
  if (filters?.to !== undefined && filters.to.trim() !== '') {
    parts.push(`to:${phrase(filters.to)}`);
  }
  if (filters?.hasAttachment === true) {
    parts.push('hasAttachments:true');
  }
  if (filters?.after !== undefined) {
    parts.push(`received>=${filters.after}`);
  }
  if (filters?.before !== undefined) {
    parts.push(`received<${filters.before}`);
  }
  return `"${parts.join(' ')}"`;
}
