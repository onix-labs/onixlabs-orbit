import { popupChooseContract } from '@shared/ipc/contracts/popup-choose-contract';
import { popupGetContentContract } from '@shared/ipc/contracts/popup-get-content-contract';
import { popupResizeContract } from '@shared/ipc/contracts/popup-resize-contract';
import type { PopupChoice } from '@shared/popups/popup-choice';
import type { PopupContent } from '@shared/popups/popup-content';
import type { PopupSize } from '@shared/popups/popup-size';

import type { PopupHosts } from '../../popups/popup-hosts';
import type { IpcInvocation } from '../ipc-invocation';
import type { IpcRegistry } from '../ipc-registry';

/**
 * Answers the pop-up windows. A message from any other window finds no host and is ignored.
 */
export class PopupHandlers {
  public constructor(private readonly hosts: PopupHosts) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      popupGetContentContract,
      async (_request: undefined, sender: IpcInvocation): Promise<PopupContent | undefined> =>
        Promise.resolve(this.hosts.hostFor(sender.senderId)?.contentFor(sender.senderId)),
    );
    registry.handle(popupResizeContract, async (size: PopupSize, sender: IpcInvocation): Promise<undefined> => {
      this.hosts.hostFor(sender.senderId)?.receiveSize(sender.senderId, size);
      return Promise.resolve(undefined);
    });
    registry.handle(popupChooseContract, async (choice: PopupChoice, sender: IpcInvocation): Promise<undefined> => {
      this.hosts.hostFor(sender.senderId)?.receiveChoice(sender.senderId, choice);
      return Promise.resolve(undefined);
    });
  }
}
