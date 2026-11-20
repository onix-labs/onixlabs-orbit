import type { WindowLock } from './window-lock';

/**
 * A window with nothing locked, as every window starts.
 */
export const unlockedWindow: WindowLock = {
  keepOnTop: false,
  pinInPlace: false,
  lockTabs: false,
  lockLayout: false,
};
