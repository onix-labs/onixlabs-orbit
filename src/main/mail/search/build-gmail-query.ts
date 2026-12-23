import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

import { dayBeside } from './day-beside';

// A term inside Gmail's double quotes is taken as written: only the quote itself (and a
// backslash, which Gmail doesn't escape with) could end it early, so both go.
function quoted(term: string): string {
  return `"${term.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim()}"`;
}

// Gmail reads a plain date as midnight in California; seconds since 1970 mean the same everywhere.
function gmailTime(day: string): string {
  return String(Date.parse(`${day}T00:00:00Z`) / 1000);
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
    // A day early, as Gmail doesn't say whether the moment itself counts; what it finds is checked again.
    parts.push(`after:${gmailTime(dayBeside(filters.after, -1))}`);
  }
  if (filters?.before !== undefined) {
    parts.push(`before:${gmailTime(filters.before)}`);
  }
  return parts.join(' ');
}
