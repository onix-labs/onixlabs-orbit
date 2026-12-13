import { originOf } from './permissions/origin-of';

/**
 * Whether a request the blocker stopped counts for the page a tab is showing or about to show. While
 * the tab is on its way to a new page, only what that page's site asked for counts: the page being
 * left can still send requests (trackers, pings) until the new one is in place.
 * @param arrivingUrl Where the tab is going, or `undefined` when it isn't going anywhere.
 * @param referrer The address of the page that asked, as the request says (empty when it doesn't).
 * @returns Returns `true` when it counts.
 */
export function isForPageArriving(arrivingUrl: string | undefined, referrer: string): boolean {
  if (arrivingUrl === undefined) {
    return true;
  }
  const arriving: string | undefined = originOf(arrivingUrl);
  return arriving !== undefined && originOf(referrer) === arriving;
}
