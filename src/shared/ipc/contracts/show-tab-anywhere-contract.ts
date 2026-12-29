import * as z from 'zod';

import { tabIdSchema } from '../../browser/tab-id-schema';
import type { WindowTabRequest } from '../../browser/window-tab-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows a tab tab search found, in whichever window it is, bringing that window to the front.
 */
export const showTabAnywhereContract: InvokeContract<WindowTabRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowTabAnywhere,
  request: z.strictObject({ windowId: z.number().int(), tabId: tabIdSchema }),
  response: emptyResponseSchema,
};
