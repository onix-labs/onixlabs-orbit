import * as z from 'zod';

import type { TemplateRequest } from '../../notes/template-request';
import { templateRequestSchema } from '../../notes/template-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a note template; notes already made from it stay as they are.
 */
export const deleteTemplateContract: InvokeContract<TemplateRequest, boolean> = {
  channel: IpcChannel.NotesDeleteTemplate,
  request: templateRequestSchema,
  response: z.boolean(),
};
