import type { MailSearchFilters } from '@shared/mail/mail-search-filters';

/**
 * Whether a message arrived within a search's days, by the same clock (UTC) as Orbit's own search
 * of kept mail. Services read a day by clocks of their own, so what they find is checked again.
 * @param receivedAt When it arrived, as an ISO date and time in UTC.
 * @param filters The filters chosen.
 */
export function isWithinDays(receivedAt: string, filters: MailSearchFilters | undefined): boolean {
  return (
    (filters?.after === undefined || receivedAt >= filters.after) &&
    (filters?.before === undefined || receivedAt < filters.before)
  );
}
