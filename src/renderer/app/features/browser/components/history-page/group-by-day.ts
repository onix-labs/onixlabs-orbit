import type { HistoryEntry } from '@shared/browser/history-entry';

import type { HistoryDay } from './history-day';

/**
 * Groups visits by the day they happened, newest first, naming today and yesterday.
 * @param entries The visits, newest first.
 * @param now The current time.
 * @returns Returns the days.
 */
export function groupByDay(entries: ReadonlyArray<HistoryEntry>, now: Date): ReadonlyArray<HistoryDay> {
  const days: Map<string, Array<HistoryEntry>> = new Map<string, Array<HistoryEntry>>();
  const today: string = now.toDateString();
  const yesterday: string = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString();
  for (const entry of entries) {
    const day: Date = new Date(entry.visitedAt);
    const key: string = day.toDateString();
    const label: string =
      key === today
        ? 'Today'
        : key === yesterday
          ? 'Yesterday'
          : day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const visits: Array<HistoryEntry> = days.get(label) ?? [];
    visits.push(entry);
    days.set(label, visits);
  }
  return [...days.entries()].map(([label, visits]: [string, Array<HistoryEntry>]): HistoryDay => ({
    label,
    entries: visits,
  }));
}
