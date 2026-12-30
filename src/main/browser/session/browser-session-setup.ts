import { BrowserWindow, type Session, type WebContents, webContents } from 'electron';

import type { AppLogger } from '../../logging/app-logger';
import { strictTransportSecurity } from '../certificates/strict-transport-security';
import { pdfDownloadHeaders } from '../preferences/pdf-download-headers';
import type { ContentBlocker } from '../blocking/content-blocker';
import type { CookiePolicy } from '../cookies/cookie-policy';
import { withoutCookies, withoutSetCookies } from '../cookies/third-party-cookie-headers';
import type { HttpsUpgrades } from '../https-first/https-upgrades';
import type { LocationSupply } from '../location/location-supply';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { UserAgentPolicy } from '../identity/user-agent-policy';
import type { PasskeySupport } from '../passkeys/passkey-support';
import type { PermissionCheckAnswer } from '../permissions/permission-check-answer';
import type { PermissionGate } from '../permissions/permission-gate';
import type { ScreenShareGate } from '../permissions/screen-share-gate';
import type { ScreenSource } from '../permissions/screen-source';
import { withIdentity } from '../with-identity';
import type { LocalFileServer } from '../local-files/local-file-server';
import type { PagePreloads } from './page-preloads';
import type { SessionRules } from './session-rules';
import { requestPage, type RequestPage } from './request-page';

/**
 * Sets up a browser session, ordinary or private, the same way: Orbit's identity on every request
 * (per site, by header, so form posts are never re-sent as plain loads), permissions through the
 * gate, screen sharing through the system's picker or Orbit's, and the page preloads.
 */
export class BrowserSessionSetup {
  public constructor(
    private readonly userAgents: UserAgentPolicy,
    private readonly preloads: PagePreloads,
    private readonly passkeys: PasskeySupport,
    private readonly screens: ScreenShareGate,
    private readonly logger: AppLogger,
    private readonly preferences: () => BrowserPreferences,
    private readonly blocker: ContentBlocker,
    /** Counts a blocked request for its page, with the page that sent it (its referrer, when it has one). */
    private readonly onBlocked: (contentsId: number, referrer: string) => void,
    private readonly onDevicesInUse: (contentsId: number) => void,
    /** Hands a page allowed the location the Mac's own; without it, location is refused. */
    private readonly location?: LocationSupply,
    /** Serves the local files the user opened; without it, no local file loads in a browser session. */
    private readonly localFiles?: LocalFileServer,
  ) {}

  /**
   * @param session The session.
   * @param rules What it goes by.
   */
  public apply(session: Session, rules: SessionRules): void {
    session.setUserAgent(this.userAgents.default.userAgent);
    session.webRequest.onBeforeSendHeaders(
      (
        details: Electron.OnBeforeSendHeadersListenerDetails,
        callback: (response: Electron.BeforeSendResponse) => void,
      ): void => {
        // A page's requests carry the identity of the page, not of each server it talks to.
        const page: RequestPage = requestPage(details);
        const headers: Record<string, string> = withIdentity(
          details.url,
          details.requestHeaders,
          this.userAgents.identityFor(page.url),
        );
        callback({
          requestHeaders: this.blocksCookies(rules.cookies, details.url, page, details.resourceType)
            ? withoutCookies(headers)
            : headers,
        });
      },
    );
    this.applyPermissions(session, rules.gate);
    this.watchResponses(session, rules);
    this.applyBlocking(session, (): boolean => this.preferences().blockAds, rules.isAllowedSite, rules.upgrades);
    // Every local file a page asks for goes through Orbit, never Chromium's own file loading, so
    // only the files the user opened (and those beside them) load. Orbit's own pages (`app:`) have
    // no handler in a browser session, so no page there can reach them.
    session.protocol.handle('file', async (request: Request): Promise<Response> =>
      this.localFiles === undefined ? new Response('Not allowed', { status: 403 }) : this.localFiles.serve(request),
    );
    session.registerPreloadScript({ type: 'frame', filePath: this.preloads.page });
    if (!this.passkeys.isAvailable) {
      session.registerPreloadScript({ type: 'frame', filePath: this.preloads.passkeyGuard });
    }
  }

  /**
   * Answers a session's permission requests through the gate, and its screen-sharing requests by
   * asking which screen or window, as the browser's own are. Docked apps' sessions get this alone:
   * they keep their own identity and preload.
   * @param session The session.
   * @param gate What answers its requests.
   * @param refused Permissions refused outright, without asking.
   * @param isGranted Says when a page asking whether it has a permission hears that it does, even a refused one.
   */
  public applyPermissions(
    session: Session,
    gate: PermissionGate,
    refused: ReadonlySet<string> = new Set<string>(),
    isGranted: PermissionCheckAnswer = (): boolean => false,
  ): void {
    session.setPermissionRequestHandler(
      (
        contents: WebContents,
        permission: string,
        callback: (granted: boolean) => void,
        details: Electron.PermissionRequest | Electron.MediaAccessPermissionRequest,
      ): void => {
        if (refused.has(permission)) {
          callback(false);
          return;
        }
        if (permission === 'display-capture') {
          void this.permitScreenShare(contents, details, callback);
          return;
        }
        void this.answer(gate, contents, permission, details, callback);
      },
    );
    session.setPermissionCheckHandler(
      (
        contents: WebContents | null,
        permission: string,
        requestingOrigin: string,
        details: Electron.PermissionCheckHandlerHandlerDetails,
      ): boolean =>
        isGranted(permission, {
          isMainFrame: details.isMainFrame,
          requestingUrl: details.requestingUrl,
          isWindowOfItsOwn: BrowserWindow.getAllWindows().some(
            (window: BrowserWindow): boolean => window.webContents === contents,
          ),
        }) ||
        (!refused.has(permission) &&
          gate.check(details.requestingUrl ?? contents?.getURL() ?? requestingOrigin, permission, details.mediaType)),
    );
    // Where the system has its own picker (macOS 15 and later) it asks, and this handler is never
    // called; elsewhere Orbit asks. Nothing is shared without the user choosing it.
    session.setDisplayMediaRequestHandler(
      (
        request: Electron.DisplayMediaRequestHandlerHandlerRequest,
        callback: (streams: Electron.Streams | null) => void,
      ): void => {
        void this.shareScreen(request, callback);
      },
      { useSystemPicker: true },
    );
  }

  /**
   * Blocks the ads and trackers the filter lists name in a session, while `isOn` says so. The page
   * itself always loads; each request stopped is counted for its page's shield.
   * @param session The session.
   * @param isOn Whether blocking is on for it, read at every request.
   * @param isAllowedSite Whether the user turned blocking off for a site (by host).
   */
  public applyBlocking(
    session: Session,
    isOn: () => boolean,
    isAllowedSite: (host: string) => boolean,
    upgrades?: HttpsUpgrades,
  ): void {
    session.webRequest.onBeforeRequest(
      (
        details: Electron.OnBeforeRequestListenerDetails,
        callback: (response: Electron.CallbackResponse) => void,
      ): void => {
        // "Always use secure connections": the tab's own plain page is tried securely first.
        const secure: string | undefined =
          upgrades !== undefined && details.resourceType === 'mainFrame' && this.preferences().httpsFirst
            ? upgrades.upgrade(details.url)
            : undefined;
        if (secure !== undefined) {
          callback({ redirectURL: secure });
          return;
        }
        const page: RequestPage = requestPage(details);
        const block: boolean =
          isOn() &&
          this.blocker.shouldBlock(
            { url: details.url, pageUrl: page.url, resourceType: details.resourceType },
            isAllowedSite,
          );
        callback({ cancel: block });
        // What the page before sends as it is left is blocked too, but isn't this page's to count.
        if (block && page.isShowing && details.webContentsId !== undefined) {
          this.onBlocked(details.webContentsId, details.referrer);
        }
      },
    );
  }

  // A session has one listener for responses: it makes a PDF page download when the user chose
  // that, and notes the sites that ask for secure connections only (sent over one), so a
  // certificate error on them is never offered as passable.
  private watchResponses(session: Session, rules: SessionRules): void {
    session.webRequest.onHeadersReceived(
      (
        details: Electron.OnHeadersReceivedListenerDetails,
        callback: (response: Electron.HeadersReceivedResponse) => void,
      ): void => {
        const pdf: Record<string, Array<string>> | undefined = pdfDownloadHeaders(
          this.preferences().pdfs,
          details.resourceType,
          details.responseHeaders,
        );
        const headers: Record<string, Array<string>> | undefined = this.blocksCookies(
          rules.cookies,
          details.url,
          requestPage(details),
          details.resourceType,
        )
          ? (withoutSetCookies(pdf ?? details.responseHeaders) ?? pdf)
          : pdf;
        callback(headers === undefined ? {} : { responseHeaders: headers });
        const header: string | undefined = strictTransportSecurity(details.responseHeaders);
        if (rules.hsts === undefined || header === undefined || !details.url.startsWith('https:')) {
          return;
        }
        const host: string = new URL(details.url).hostname;
        void rules.hsts.record(host, header).catch((error: unknown): void => {
          this.logger.warn('browser', 'Could not keep a site’s secure-connections-only request.', error);
        });
      },
    );
  }

  // A request sent as its page is left must pass for that page and for the one now in the tab, so
  // leaving a page never lets cookies through that either page would hold back.
  private blocksCookies(cookies: CookiePolicy, url: string, page: RequestPage, resourceType: string): boolean {
    return cookies.blocks(url, page.url, resourceType) || cookies.blocks(url, page.tabUrl, resourceType);
  }

  private async permitScreenShare(
    contents: WebContents,
    details: Electron.PermissionRequest | Electron.MediaAccessPermissionRequest,
    callback: (granted: boolean) => void,
  ): Promise<void> {
    const origin: unknown = Reflect.get(details, 'securityOrigin');
    try {
      const granted: boolean = await this.screens.permit({
        contentsId: contents.id,
        origin: typeof origin === 'string' ? origin : details.requestingUrl,
      });
      if (granted) {
        this.onDevicesInUse(contents.id);
      } else {
        this.logger.info('browser', `Refused screen sharing for ${details.requestingUrl}.`);
      }
      callback(granted);
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not ask about screen sharing.', error);
      callback(false);
    }
  }

  private async shareScreen(
    request: Electron.DisplayMediaRequestHandlerHandlerRequest,
    callback: (streams: Electron.Streams | null) => void,
  ): Promise<void> {
    const contents: WebContents | undefined = request.frame === null ? undefined : webContents.fromFrame(request.frame);
    try {
      const source: ScreenSource | undefined =
        contents === undefined
          ? undefined
          : await this.screens.choose({ contentsId: contents.id, origin: request.securityOrigin });
      callback(source === undefined ? null : { video: { id: source.id, name: source.name } });
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not offer screen sharing.', error);
      callback(null);
    }
  }

  private async answer(
    gate: PermissionGate,
    contents: WebContents,
    permission: string,
    details: Electron.PermissionRequest | Electron.MediaAccessPermissionRequest,
    callback: (granted: boolean) => void,
  ): Promise<void> {
    const types: unknown = Reflect.get(details, 'mediaTypes');
    const mediaTypes: ReadonlyArray<string> = Array.isArray(types)
      ? types.filter((type: unknown): type is string => typeof type === 'string')
      : [];
    try {
      const allowed: boolean = await gate.request({
        contentsId: contents.id,
        url: details.requestingUrl,
        permission,
        mediaTypes,
      });
      // Allowed to know the location: the page gets the Mac's, or a refusal saying why there is none.
      const granted: boolean =
        allowed && permission === 'geolocation' ? ((await this.location?.supply(contents.id)) ?? false) : allowed;
      if (granted && permission === 'media') {
        // A camera or microphone in use: the tab mustn't sleep.
        this.onDevicesInUse(contents.id);
      }
      if (!granted) {
        this.logger.info('browser', `Refused ${permission} for ${details.requestingUrl}.`);
      }
      callback(granted);
    } catch (error: unknown) {
      this.logger.warn('browser', `Could not answer ${permission}.`, error);
      callback(false);
    }
  }
}
