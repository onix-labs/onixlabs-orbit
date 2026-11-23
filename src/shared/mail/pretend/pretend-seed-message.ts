import type { MailAddress } from '../mail-address';
import type { MailBody } from '../mail-body';
import type { MailCategory } from '../mail-category';
import type { PretendFolderKey } from './pretend-folder-key';
import type { PretendSeedAttachment } from './pretend-seed-attachment';

/**
 * One message of the pretend inbox, as written in the seed. Times are relative to "now", so the
 * inbox always looks fresh.
 */
export interface PretendSeedMessage {
  readonly key: string;
  readonly folder: PretendFolderKey;
  readonly thread: string;
  readonly from: MailAddress;
  readonly to: ReadonlyArray<MailAddress>;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly subject: string;
  readonly minutesAgo: number;
  readonly isRead: boolean;
  readonly isFlagged: boolean;
  readonly body: MailBody;
  readonly attachments: ReadonlyArray<PretendSeedAttachment>;
  /** The `List-Unsubscribe` and `List-Unsubscribe-Post` headers, for a newsletter. */
  readonly listUnsubscribe?: readonly [string, string] | undefined;
  /** The inbox tab it is sorted into, as Gmail would. */
  readonly category?: MailCategory | undefined;
}
