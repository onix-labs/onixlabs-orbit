import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

// A term inside Gmail's double quotes is taken as written: only the quote itself (and a
// backslash, which Gmail doesn't escape with) could end it early, so both go.
function quoted(term: string): string {
  return `"${term.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim()}"`;
}

function gmailDay(day: string): string {
  return day.replaceAll('-', '/');
}

/**
 * Turns a search into Gmail's own search words (`q`): each word quoted, so Gmail's operators
 * typed in it (`from:`, `OR`, `-`, `{}`) are just text, and each filter as Gmail's own operator.
 * @param query What the user typed.
 * @param filters The filters chosen.
 * @returns Returns the `q` value.
 */
export function buildGmailQuery(query: string, filters: MailSearchFilters | undefined): string {
  const parts: Array<string> = query
    .split(/\s+/)
    .filter((word: string): boolean => word.replace(/["\\]/g, '') !== '')
    .map(quoted);
  if (filters?.from !== undefined && filters.from.trim() !== '') {
    parts.push(`from:${quoted(filters.from)}`);
  }
  if (filters?.to !== undefined && filters.to.trim() !== '') {
    parts.push(`to:${quoted(filters.to)}`);
  }
  if (filters?.hasAttachment === true) {
    parts.push('has:attachment');
  }
  if (filters?.isUnread === true) {
    parts.push('is:unread');
  }
  if (filters?.isFlagged === true) {
    parts.push('is:starred');
  }
  if (filters?.after !== undefined) {
    parts.push(`after:${gmailDay(filters.after)}`);
  }
  if (filters?.before !== undefined) {
    parts.push(`before:${gmailDay(filters.before)}`);
  }
  return parts.join(' ');
}
