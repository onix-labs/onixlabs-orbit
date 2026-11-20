import type { PopupContent } from '../../popups/popup-content';
import { optionalPopupContentSchema } from '../../popups/optional-popup-content-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads what the asking pop-up window should show, for a pop-up that loaded after it was sent.
 */
export const popupGetContentContract: InvokeContract<EmptyRequest, PopupContent | undefined> = {
  channel: IpcChannel.PopupGetContent,
  request: emptyRequestSchema,
  response: optionalPopupContentSchema,
};
