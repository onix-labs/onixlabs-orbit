import * as z from 'zod';

import type { NoteLink } from '../../notes/note-link';
import { noteLinkSchema } from '../../notes/note-link-schema';
import type { SuggestLinksRequest } from '../../notes/suggest-links-request';
import { suggestLinksRequestSchema } from '../../notes/suggest-links-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Suggests notes to link to, for what has been typed after `[[`.
 */
export const suggestLinksContract: InvokeContract<SuggestLinksRequest, ReadonlyArray<NoteLink>> = {
  channel: IpcChannel.NotesSuggestLinks,
  request: suggestLinksRequestSchema,
  response: z.array(noteLinkSchema),
};
