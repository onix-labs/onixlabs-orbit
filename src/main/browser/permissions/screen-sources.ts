import type { ScreenSource } from './screen-source';

/**
 * Lists the screens and windows that could be shared. An abstraction over Electron's
 * `desktopCapturer`, so screen sharing is tested without Electron.
 */
export abstract class ScreenSources {
  public abstract list(): Promise<ReadonlyArray<ScreenSource>>;
}
