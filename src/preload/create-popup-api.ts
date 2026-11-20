import { popupChooseContract } from '@shared/ipc/contracts/popup-choose-contract';
import { popupContentChangedContract } from '@shared/ipc/contracts/popup-content-changed-contract';
import { popupGetContentContract } from '@shared/ipc/contracts/popup-get-content-contract';
import { popupResizeContract } from '@shared/ipc/contracts/popup-resize-contract';
import type { PopupApi } from '@shared/ipc/popup-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { PopupChoice } from '@shared/popups/popup-choice';
import type { PopupContent } from '@shared/popups/popup-content';
import type { PopupContentListener } from '@shared/popups/popup-content-listener';
import type { PopupSize } from '@shared/popups/popup-size';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the API the pop-up preload exposes as `window.orbitPopup`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createPopupApi(port: IpcRendererPort): PopupApi {
  const getContent: Invoker<undefined, PopupContent | undefined> = createInvoker(port, popupGetContentContract);
  const resize: Invoker<PopupSize, undefined> = createInvoker(port, popupResizeContract);
  const choose: Invoker<PopupChoice, undefined> = createInvoker(port, popupChooseContract);
  const onContent: Subscriber<PopupContent | undefined> = createSubscriber(port, popupContentChangedContract);
  return {
    getContent: async (): Promise<PopupContent | undefined> => getContent(undefined),
    onContent: (listener: PopupContentListener): Unsubscribe => onContent(listener),
    resize: async (size: PopupSize): Promise<void> => {
      await resize(size);
    },
    choose: async (choice: PopupChoice): Promise<void> => {
      await choose(choice);
    },
  };
}
