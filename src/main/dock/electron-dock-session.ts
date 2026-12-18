import type { DockUserAgent } from '@shared/dock/dock-user-agent';
import { session as sessions, type Session, type WebContents, webContents } from 'electron';

import type { ClientHintHeaders } from '../browser/client-hint-headers';
import type { UserAgentParts } from '../browser/user-agent-parts';
import type { AppLogger } from '../logging/app-logger';
import { AppUserAgent } from './app-user-agent';
import { composeDockClientHints } from './compose-dock-client-hints';
import { composeDockUserAgent } from './compose-dock-user-agent';
import type { CookieJar } from './cookie-jar';
import { DockSession } from './dock-session';
import { readBoundedBody } from '../net/read-bounded-body';
import { maximumIconBytes, toIconDataUrl } from '../net/to-icon-data-url';
import { withDockClientHints } from './with-dock-client-hints';

/** An icon that takes longer than this is given up on, and the next one tried. */
const iconTimeoutMs: number = 10_000;
/** A manifest is wanted only for its icons, so it gets less time than an icon. */
const manifestTimeoutMs: number = 5_000;
/** Real manifests are a few KB; one far larger is not read. */
const maximumManifestBytes: number = 128 * 1024;

// Permissions a docked app gets without asking while the browser has not taken over its
// permissions (the browser asks the user for the rest, in the window showing the app).
// Notifications are not among them: the app's preload replaces the site's notifications with
// Orbit's own.
const grantedPermissions: ReadonlySet<string> = new Set<string>(['fullscreen', 'clipboard-sanitized-write']);

/**
 * {@link DockSession} over an Electron session in its own persistent partition.
 */
export class ElectronDockSession extends DockSession {
  public readonly session: Session;
  public readonly cookies: CookieJar;

  /** The identity the app's pages send, which follows the user's choice. */
  public readonly userAgent: AppUserAgent = new AppUserAgent('');
  private hints: ClientHintHeaders | undefined = undefined;
  private readonly pageIds: Set<number> = new Set<number>();

  public constructor(
    partition: string,
    userAgent: DockUserAgent,
    private readonly identity: UserAgentParts,
    logger: AppLogger,
  ) {
    super();
    this.session = sessions.fromPartition(partition);
    this.cookies = this.session.cookies;
    this.setUserAgent(userAgent);
    this.session.webRequest.onBeforeSendHeaders(
      (
        details: Electron.OnBeforeSendHeadersListenerDetails,
        callback: (response: Electron.BeforeSendResponse) => void,
      ): void => {
        callback({ requestHeaders: withDockClientHints(details.url, details.requestHeaders, this.hints) });
      },
    );
    this.session.setPermissionRequestHandler(
      (contents: WebContents, permission: string, callback: (granted: boolean) => void): void => {
        const granted: boolean = grantedPermissions.has(permission);
        if (!granted) {
          logger.info('dock', `Refused ${permission} for ${contents.getURL()}.`);
        }
        callback(granted);
      },
    );
    this.session.setPermissionCheckHandler((_contents: WebContents | null, permission: string): boolean =>
      grantedPermissions.has(permission),
    );
  }

  /** Remembers a page in this session, so a new identity reaches it as well as the session. */
  public attach(contentsId: number): void {
    this.pageIds.add(contentsId);
  }

  public setUserAgent(userAgent: DockUserAgent): void {
    this.userAgent.current = composeDockUserAgent(userAgent, this.identity);
    this.hints = composeDockClientHints(userAgent, this.identity);
    this.session.setUserAgent(this.userAgent.current);
    // A session's User-Agent only reaches pages created after it is set.
    for (const id of this.pageIds) {
      const contents: WebContents | undefined = webContents.fromId(id);
      if (contents === undefined || contents.isDestroyed()) {
        this.pageIds.delete(id);
      } else {
        contents.setUserAgent(this.userAgent.current);
      }
    }
  }

  public async clear(): Promise<void> {
    await Promise.all([this.session.clearStorageData(), this.session.clearCache(), this.session.clearAuthCache()]);
  }

  public async fetchIcon(url: string): Promise<string | undefined> {
    const response: Response | undefined = await this.fetchWithoutCookies(url, iconTimeoutMs);
    if (response === undefined) {
      return undefined;
    }
    const body: Uint8Array | undefined = await readBoundedBody(response, maximumIconBytes);
    return body === undefined ? undefined : toIconDataUrl(response.headers.get('content-type'), body);
  }

  public async fetchManifest(url: string): Promise<string | undefined> {
    const response: Response | undefined = await this.fetchWithoutCookies(url, manifestTimeoutMs);
    if (response === undefined) {
      return undefined;
    }
    const body: Uint8Array | undefined = await readBoundedBody(response, maximumManifestBytes);
    return body === undefined ? undefined : new TextDecoder().decode(body);
  }

  // Without the app's cookies: an icon needs no sign-in, and a signed-in request could fetch a
  // private picture that the address of an "icon" happens to point at. Only `https:`, before and
  // after any redirect.
  private async fetchWithoutCookies(url: string, timeoutMs: number): Promise<Response | undefined> {
    if (!url.startsWith('https:')) {
      return undefined;
    }
    const response: Response = await this.session.fetch(url, {
      credentials: 'omit',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok || (response.url !== '' && !response.url.startsWith('https:'))) {
      await response.body?.cancel();
      return undefined;
    }
    return response;
  }
}
