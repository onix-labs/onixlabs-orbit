import { isPopupApi } from './is-popup-api';
import type { PopupBridge } from './popup-bridge';
import { PreloadPopupBridge } from './preload-popup-bridge';
import { PreviewPopupBridge } from './preview-popup-bridge';

/**
 * Builds the bridge for a pop-up window: the pop-up preload's API inside Orbit, or an in-memory one
 * in an ordinary browser.
 * @param global The window's global object.
 * @returns Returns the bridge.
 */
export function createPopupBridge(global: Window): PopupBridge {
  const api: unknown = Reflect.get(global, 'orbitPopup');
  return isPopupApi(api) ? new PreloadPopupBridge(api) : new PreviewPopupBridge();
}
