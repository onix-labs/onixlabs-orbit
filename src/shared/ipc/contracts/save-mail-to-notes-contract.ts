import type { CopiedMessage } from '../../mail/copied-message';
import { copiedMessageSchema } from '../../mail/copied-message-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves a message as a note (through `notes.create-note`): its subject, sender, date and text.
 */
export const saveMailToNotesContract: InvokeContract<MessageRef, CopiedMessage> = {
  channel: IpcChannel.MailSaveToNotes,
  request: messageRefSchema,
  response: copiedMessageSchema,
};
