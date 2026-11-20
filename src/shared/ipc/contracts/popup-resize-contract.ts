import { popupSizeSchema } from '../../popups/popup-size-schema';
import type { PopupSize } from '../../popups/popup-size';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reports the size a pop-up's content rendered at, so the main process can fit and show it.
 */
export const popupResizeContract: InvokeContract<PopupSize, EmptyResponse> = {
  channel: IpcChannel.PopupResize,
  request: popupSizeSchema,
  response: emptyResponseSchema,
};
