import { openedSchema } from '../../models/opened-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the user where to save the bookmarks, as the HTML file every browser imports. Answers
 * `false` when the user cancelled.
 */
export const exportBookmarksContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.BrowserExportBookmarks,
  request: emptyRequestSchema,
  response: openedSchema,
};
