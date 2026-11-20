import type { Cookie, CookiesGetFilter, CookiesSetDetails } from 'electron';

/**
 * The part of an Electron session's cookie jar that copying needs.
 */
export interface CookieJar {
  get(filter: CookiesGetFilter): Promise<Array<Cookie>>;
  set(details: CookiesSetDetails): Promise<void>;
}
