import * as z from 'zod';

import type { NoteTemplate } from '../../notes/note-template';
import { noteTemplateSchema } from '../../notes/note-template-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the note templates, by name.
 */
export const listTemplatesContract: InvokeContract<EmptyRequest, ReadonlyArray<NoteTemplate>> = {
  channel: IpcChannel.NotesListTemplates,
  request: emptyRequestSchema,
  response: z.array(noteTemplateSchema),
};
