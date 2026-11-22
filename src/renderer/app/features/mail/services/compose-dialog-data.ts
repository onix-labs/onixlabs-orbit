import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { MailSignature } from '@shared/mail/mail-signature';

import type { ComposeDraft } from './compose-draft';
import type { ComposeOutbox } from './compose-outbox';

/**
 * What the compose dialog is opened with.
 */
export interface ComposeDialogData {
  readonly draft: ComposeDraft;
  /** The accounts the user may write from. */
  readonly accounts: ReadonlyArray<ConnectedAccount>;
  /** Sends or keeps what the user wrote, while the window waits. */
  readonly outbox: ComposeOutbox;
  /** Each account's signature, so changing the account a new message is from changes it too. */
  readonly signatures?: ReadonlyArray<MailSignature> | undefined;
}
