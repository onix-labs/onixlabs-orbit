import * as z from 'zod';

import type { TagCount } from '../../notes/tag-count';
import { tagCountSchema } from '../../notes/tag-count-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the tags on everyday notes, with how many notes carry each.
 */
export const listTagsContract: InvokeContract<EmptyRequest, ReadonlyArray<TagCount>> = {
  channel: IpcChannel.NotesListTags,
  request: emptyRequestSchema,
  response: z.array(tagCountSchema),
};
