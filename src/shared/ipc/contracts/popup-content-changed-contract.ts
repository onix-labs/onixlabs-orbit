import type { PopupContent } from '../../popups/popup-content';
import { optionalPopupContentSchema } from '../../popups/optional-popup-content-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells a pop-up window what to show now, or that it is hidden.
 */
export const popupContentChangedContract: EventContract<PopupContent | undefined> = {
  channel: IpcChannel.PopupContentChanged,
  payload: optionalPopupContentSchema,
};
