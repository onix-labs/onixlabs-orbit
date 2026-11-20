import type { Session } from 'electron';

import type { WebSessionKind } from './web-session-kind';

/**
 * A web session some part created, so other parts (downloads, permissions) can attach to it.
 */
export interface WebSessionEntry {
  readonly session: Session;
  readonly kind: WebSessionKind;
  readonly label: string;
}
