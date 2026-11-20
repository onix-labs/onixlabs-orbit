import type { MailMessage } from '../mail-message';
import type { PretendFile } from './pretend-file';

/**
 * One stored message of the pretend inbox, with its attachments' content.
 */
export interface PretendEntry {
  readonly message: MailMessage;
  readonly files: ReadonlyArray<PretendFile>;
}
