import type { Session, WebContents } from 'electron';

import type { AppLogger } from '../../logging/app-logger';
import type { UserAgentPolicy } from '../identity/user-agent-policy';
import type { PasskeySupport } from '../passkeys/passkey-support';
import type { PermissionGate } from '../permissions/permission-gate';
import { withIdentity } from '../with-identity';
import type { PagePreloads } from './page-preloads';

/**
 * Sets up a browser session, ordinary or private, the same way: Orbit's identity on every request
 * (per site, by header, so form posts are never re-sent as plain loads), permissions through the
 * gate, and the page preloads.
 */
export class BrowserSessionSetup {
  public constructor(
    private readonly userAgents: UserAgentPolicy,
    private readonly preloads: PagePreloads,
    private readonly passkeys: PasskeySupport,
    private readonly logger: AppLogger,
  ) {}

  public apply(session: Session, gate: PermissionGate): void {
    session.setUserAgent(this.userAgents.default.userAgent);
    session.webRequest.onBeforeSendHeaders(
      (
        details: Electron.OnBeforeSendHeadersListenerDetails,
        callback: (response: Electron.BeforeSendResponse) => void,
      ): void => {
        // A page's requests carry the identity of the page, not of each server it talks to.
        const pageUrl: string =
          details.resourceType === 'mainFrame' ? details.url : (details.webContents?.getURL() ?? details.url);
        callback({
          requestHeaders: withIdentity(details.url, details.requestHeaders, this.userAgents.identityFor(pageUrl)),
        });
      },
    );
    this.applyPermissions(session, gate);
    session.registerPreloadScript({ type: 'frame', filePath: this.preloads.page });
    if (!this.passkeys.isAvailable) {
      session.registerPreloadScript({ type: 'frame', filePath: this.preloads.passkeyGuard });
    }
  }

  /**
   * Answers a session's permission requests through the gate, as the browser's own are. Docked
   * apps' sessions get this alone: they keep their own identity and preload.
   * @param session The session.
   * @param gate What answers its requests.
   * @param refused Permissions refused outright, without asking.
   */
  public applyPermissions(
    session: Session,
    gate: PermissionGate,
    refused: ReadonlySet<string> = new Set<string>(),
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
        !refused.has(permission) &&
        gate.check(details.requestingUrl ?? contents?.getURL() ?? requestingOrigin, permission, details.mediaType),
    );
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
      const granted: boolean = await gate.request({
        contentsId: contents.id,
        url: details.requestingUrl,
        permission,
        mediaTypes,
      });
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
