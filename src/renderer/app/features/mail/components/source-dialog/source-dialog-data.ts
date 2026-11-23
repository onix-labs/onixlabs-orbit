import type { MessageRef } from '@shared/mail/message-ref';

/**
 * Which message's source to show.
 */
export interface SourceDialogData {
  readonly ref: MessageRef;
  readonly subject: string;
}
