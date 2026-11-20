import type { OutgoingMail } from '@shared/mail/outgoing-mail';

import type { ComposeAction } from './compose-action';

/**
 * What the compose dialog closes with.
 */
export interface ComposeResult {
  readonly action: ComposeAction;
  readonly mail: OutgoingMail;
}
