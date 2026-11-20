import type { PopupApi } from '@shared/ipc/popup-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { PopupChoice } from '@shared/popups/popup-choice';
import type { PopupContent } from '@shared/popups/popup-content';
import type { PopupContentListener } from '@shared/popups/popup-content-listener';
import type { PopupSize } from '@shared/popups/popup-size';

/**
 * A pop-up window's only way to the main process. Provided over the pop-up preload's API in the app,
 * and in memory in tests and in a plain browser.
 */
export abstract class PopupBridge implements PopupApi {
  public abstract getContent(): Promise<PopupContent | undefined>;

  public abstract onContent(listener: PopupContentListener): Unsubscribe;

  public abstract resize(size: PopupSize): Promise<void>;

  public abstract choose(choice: PopupChoice): Promise<void>;
}
