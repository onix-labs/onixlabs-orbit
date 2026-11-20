import type { PopupChoice } from '../popups/popup-choice';
import type { PopupContent } from '../popups/popup-content';
import type { PopupContentListener } from '../popups/popup-content-listener';
import type { PopupSize } from '../popups/popup-size';
import type { Unsubscribe } from './unsubscribe';

/**
 * Everything the pop-up preload exposes to a pop-up window, as `window.orbitPopup`: what to show,
 * and the two ways to answer. A pop-up window has no other way to the main process.
 */
export interface PopupApi {
  getContent(): Promise<PopupContent | undefined>;
  onContent(listener: PopupContentListener): Unsubscribe;
  resize(size: PopupSize): Promise<void>;
  choose(choice: PopupChoice): Promise<void>;
}
