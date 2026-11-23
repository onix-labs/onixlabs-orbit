import { maximumIncomingLinkLength } from '../system/incoming-links';
import { isWebUrl } from './is-web-url';

/**
 * Checks a link another app handed Orbit before a tab opens it: a web address only (never a file,
 * a script or another app's scheme), of a sensible length, and with no user name or password in
 * it, which another app could use to dress one site up as another.
 * @param url The link.
 * @returns Returns `true` when it may open.
 */
export function isAcceptableIncomingLink(url: string): boolean {
  if (url.length > maximumIncomingLinkLength || !isWebUrl(url)) {
    return false;
  }
  const parsed: URL = new URL(url);
  return parsed.username === '' && parsed.password === '';
}
