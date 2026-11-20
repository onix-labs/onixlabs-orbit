import type { MailFolderRef } from '@shared/mail/mail-folder-ref';

import type { MailboxKind } from './mailbox-kind';

/**
 * The mailbox the user picked in the sidebar.
 */
export interface MailboxSelection {
  readonly kind: MailboxKind;
  /** The folder, when the kind is `Folder`. */
  readonly folder: MailFolderRef | undefined;
}
