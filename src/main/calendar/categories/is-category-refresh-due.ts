import { CategoryListOutcome } from './category-list-outcome';
import type { RemoteCategory } from './remote-category';
import type { StoredCategoryList } from './stored-category-list';

const hour: number = 60 * 60_000;
/** A list is asked for again daily, so a colour changed in Outlook arrives. */
const refreshInterval: number = 24 * hour;
/**
 * An event may carry a category the list lacks (Outlook keeps it, colourless); the list is asked
 * for again at most hourly for one, in case it was just made.
 */
const unknownInterval: number = hour;

/**
 * Whether the sync should ask an account for its category list again.
 * @param stored The list kept, if any.
 * @param seen The categories on the events just fetched, in lower case.
 * @param now The moment, in milliseconds since the epoch.
 * @returns Returns `true` when it should.
 */
export function isCategoryRefreshDue(
  stored: StoredCategoryList | undefined,
  seen: ReadonlySet<string>,
  now: number,
): boolean {
  // An account without the permission is checked each time: no request is made until a reconnect
  // grants it, and then the colours arrive at once.
  if (stored === undefined || stored.outcome === CategoryListOutcome.NotGranted) {
    return true;
  }
  const age: number = now - stored.fetchedAt;
  if (age >= refreshInterval || age < 0) {
    return true;
  }
  if (stored.outcome !== CategoryListOutcome.Listed || age < unknownInterval) {
    return false;
  }
  const known: ReadonlySet<string> = new Set<string>(
    stored.categories.map((category: RemoteCategory): string => category.name.toLowerCase()),
  );
  return [...seen].some((name: string): boolean => !known.has(name));
}
