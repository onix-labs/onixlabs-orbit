import type { PopupApi } from '@shared/ipc/popup-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { PopupChoice } from '@shared/popups/popup-choice';
import type { PopupContent } from '@shared/popups/popup-content';
import type { PopupContentListener } from '@shared/popups/popup-content-listener';
import type { PopupSize } from '@shared/popups/popup-size';

import { PopupBridge } from './popup-bridge';

/**
 * {@link PopupBridge} over the API the pop-up preload exposed as `window.orbitPopup`.
 */
export class PreloadPopupBridge extends PopupBridge {
  public constructor(private readonly api: PopupApi) {
    super();
  }

  public async getContent(): Promise<PopupContent | undefined> {
    return this.api.getContent();
  }

  public onContent(listener: PopupContentListener): Unsubscribe {
    return this.api.onContent(listener);
  }

  public async resize(size: PopupSize): Promise<void> {
    await this.api.resize(size);
  }

  public async choose(choice: PopupChoice): Promise<void> {
    await this.api.choose(choice);
  }
}
