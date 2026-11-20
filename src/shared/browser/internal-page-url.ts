import type { InternalPage } from './internal-page';

/**
 * The address the address bar shows for one of Orbit's own pages.
 * @param page The page.
 * @returns Returns `orbit://` followed by the page's name.
 */
export function internalPageUrl(page: InternalPage): string {
  return `orbit://${page}`;
}
