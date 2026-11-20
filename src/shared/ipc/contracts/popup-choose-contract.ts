import { popupChoiceSchema } from '../../popups/popup-choice-schema';
import type { PopupChoice } from '../../popups/popup-choice';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reports what the user did in a pop-up.
 */
export const popupChooseContract: InvokeContract<PopupChoice, EmptyResponse> = {
  channel: IpcChannel.PopupChoose,
  request: popupChoiceSchema,
  response: emptyResponseSchema,
};
