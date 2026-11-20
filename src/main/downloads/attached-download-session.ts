import type { WebSessionKind } from '../web/web-session-kind';
import type { DownloadSession } from './download-session';

/**
 * A web session the download manager listens to, with what it is for and its name.
 */
export interface AttachedDownloadSession {
  readonly session: DownloadSession;
  readonly kind: WebSessionKind;
  /** Stable across runs (such as "Browser"), so a download carries on in the session it came from. */
  readonly label: string;
}
