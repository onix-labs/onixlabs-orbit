import type { DockUserAgent } from '@shared/dock/dock-user-agent';

import type { CookieJar } from './cookie-jar';
import type { CookieStore } from './cookie-store';

/**
 * A docked app's own web session: its cookies, storage and identity, apart from the browser's and
 * every other app's.
 */
export abstract class DockSession implements CookieStore {
  public abstract readonly cookies: CookieJar;

  public abstract setUserAgent(userAgent: DockUserAgent): void;

  /** Clears the session's cookies, storage and caches. */
  public abstract clear(): Promise<void>;

  /**
   * Downloads a site icon in this session, so the site's cookies apply.
   * @param url The icon's address.
   * @returns Returns the icon as a `data:` address, or `undefined` when it is not a usable image.
   */
  public abstract fetchIcon(url: string): Promise<string | undefined>;

  /**
   * Downloads a site's web app manifest, without cookies, for the icons it lists.
   * @param url The manifest's address.
   * @returns Returns its text, or `undefined` when it is not `https:`, fails, is too large or slow.
   */
  public abstract fetchManifest(url: string): Promise<string | undefined>;
}
