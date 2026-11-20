import type { DockAppId } from '@shared/dock/dock-app-id';

/**
 * Brings Orbit's windows forward for the dock. An abstraction over Electron's windows.
 */
export abstract class DockWindowHost {
  /**
   * Brings a window forward and asks it to show an app, opening a window if there is none.
   * @param appId The app.
   * @param windowId The window showing the app's page now, which is preferred, if any.
   */
  public abstract bringForward(appId: DockAppId, windowId: number | undefined): Promise<void>;
}
