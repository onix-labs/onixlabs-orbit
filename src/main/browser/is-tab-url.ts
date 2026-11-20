import { isViewSourceUrl } from './is-view-source-url';
import { isWebUrl } from './is-web-url';

/**
 * Checks that a tab may show an address: a web page, or a web page's source.
 * @param url The address.
 * @returns Returns `true` when it may.
 */
export function isTabUrl(url: string): boolean {
  return isWebUrl(url) || isViewSourceUrl(url);
}
