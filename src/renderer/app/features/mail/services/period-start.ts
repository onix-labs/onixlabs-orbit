import { SearchPeriod } from './search-period';

const days: ReadonlyMap<SearchPeriod, number> = new Map<SearchPeriod, number>([
  [SearchPeriod.Week, 7],
  [SearchPeriod.Month, 31],
  [SearchPeriod.Year, 366],
]);

/**
 * The first day a period covers, as `YYYY-MM-DD`.
 * @param period How far back.
 * @param now Today.
 * @returns Returns the day, or `undefined` for any time.
 */
export function periodStart(period: SearchPeriod, now: Date): string | undefined {
  const back: number | undefined = days.get(period);
  if (back === undefined) {
    return undefined;
  }
  return new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10);
}
