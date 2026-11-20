/**
 * Shows when a message arrived the way a mail list does: the time today, the day and month this
 * year, and the full date before that.
 * @param iso When it arrived, as an ISO date and time.
 * @param now The current time.
 * @returns Returns the text.
 */
export function formatMailDate(iso: string, now: Date): string {
  const date: Date = new Date(iso);
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
