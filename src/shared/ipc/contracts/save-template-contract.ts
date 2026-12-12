import type { NoteTemplate } from '../../notes/note-template';
import { noteTemplateSchema } from '../../notes/note-template-schema';
import type { SaveTemplateRequest } from '../../notes/save-template-request';
import { saveTemplateRequestSchema } from '../../notes/save-template-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps a note as a template, replacing the template of that name if there is one.
 */
export const saveTemplateContract: InvokeContract<SaveTemplateRequest, NoteTemplate> = {
  channel: IpcChannel.NotesSaveTemplate,
  request: saveTemplateRequestSchema,
  response: noteTemplateSchema,
};
