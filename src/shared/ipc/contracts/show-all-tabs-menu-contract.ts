import { anchorRequestSchema } from '../../browser/anchor-request-schema';
import type { AnchorRequest } from '../../browser/anchor-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows the list of the window's tabs under the chevron at the end of the tab strip, over the page.
 * The main process shows or closes the tabs chosen.
 */
export const showAllTabsMenuContract: InvokeContract<AnchorRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowAllTabsMenu,
  request: anchorRequestSchema,
  response: emptyResponseSchema,
};
