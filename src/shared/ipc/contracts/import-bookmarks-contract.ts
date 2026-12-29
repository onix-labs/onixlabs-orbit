import * as z from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user for a bookmarks file (the HTML format every browser exports) and imports it into a
 * new folder. Answers with how many bookmarks were imported; 0 when the user cancelled.
 */
export const importBookmarksContract: InvokeContract<EmptyRequest, number> = {
  channel: IpcChannel.BrowserImportBookmarks,
  request: emptyRequestSchema,
  response: z.number().int().min(0),
};
