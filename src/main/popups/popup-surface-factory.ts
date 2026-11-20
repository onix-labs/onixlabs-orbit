import type { PopupMode } from '@shared/popups/popup-mode';

import type { PopupSurface } from './popup-surface';

/**
 * Makes the pop-up windows of one Orbit window.
 */
export abstract class PopupSurfaceFactory {
  public abstract create(mode: PopupMode): PopupSurface;
}
