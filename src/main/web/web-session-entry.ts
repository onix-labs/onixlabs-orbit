import type { Session } from 'electron';

import type { WebSessionKind } from './web-session-kind';

/**
 * A web session some part created, so other parts (downloads, permissions) can attach to it.
 * Always an Electron `Session` in the app; tests may use a stand-in.
 */
export interface WebSessionEntry<TSession = Session> {
  readonly session: TSession;
  readonly kind: WebSessionKind;
  readonly label: string;
}
