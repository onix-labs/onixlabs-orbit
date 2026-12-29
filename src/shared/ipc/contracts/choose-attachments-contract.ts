import * as z from 'zod';

import type { Attachment } from '../../notes/attachment';
import { attachmentSchema } from '../../notes/attachment-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for files to attach to a note (the main process shows the file chooser and reads
 * them) and answers those kept: none when the user cancels.
 */
export const chooseAttachmentsContract: InvokeContract<EmptyRequest, ReadonlyArray<Attachment>> = {
  channel: IpcChannel.NotesChooseAttachments,
  request: emptyRequestSchema,
  response: z.array(attachmentSchema),
};
