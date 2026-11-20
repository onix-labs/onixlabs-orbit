import type { CookieJar } from './cookie-jar';

/**
 * Anything with a cookie jar, such as an Electron session, so copying can be tested without Electron.
 */
export interface CookieStore {
  readonly cookies: CookieJar;
}
