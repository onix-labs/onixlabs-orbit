import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * One page of what changed in a folder since the last sync.
 */
export interface FolderSyncPage {
  /** Messages that are new or changed. */
  readonly changed: ReadonlyArray<MailMessageSummary>;
  /** Messages that left the folder (moved or deleted). */
  readonly removed: ReadonlyArray<MailMessageId>;
  /** Whether `changed` is the folder's whole recent content, so anything else cached for it has gone. */
  readonly replacesAll: boolean;
  /** Where the next sync carries on from; `undefined` starts over. */
  readonly cursor: string | undefined;
  /** Whether another page is waiting now. */
  readonly hasMore: boolean;
  /**
   * Every folder each changed message is in, for providers whose messages can be in several (Gmail's
   * labels). Without it, a message joins the folder synced and stays in any others until their
   * own syncs say it left.
   */
  readonly folderIdsOf?: ReadonlyMap<MailMessageId, ReadonlyArray<MailFolderId>> | undefined;
}
