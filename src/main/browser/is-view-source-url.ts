import { isWebUrl } from './is-web-url';

const prefix: string = 'view-source:';

/**
 * Checks that an address is Chromium's source view of an ordinary web page, as View Page Source
 * opens. Chromium draws the source as text, running none of the page's scripts, and fetches it in
 * the tab's own session; anything but a web page's source (a file's, another app's) is refused.
 * @param url The address.
 * @returns Returns `true` when it is.
 */
export function isViewSourceUrl(url: string): boolean {
  return url.toLowerCase().startsWith(prefix) && isWebUrl(url.slice(prefix.length));
}
