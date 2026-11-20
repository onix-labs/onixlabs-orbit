import type { MenuCommandListener } from '../menus/menu-command-listener';
import type { AppInfo } from '../models/app-info';
import type { ExternalUrlRequest } from '../models/external-url-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * What a window may ask about, or of, the app as a whole.
 */
export interface AppApi {
  getInfo(): Promise<AppInfo>;
  openExternal(request: ExternalUrlRequest): Promise<boolean>;
  /** Hears the application menu's contributed items (Go, Settings, New Message) sent to this window. */
  onMenuCommand(listener: MenuCommandListener): Unsubscribe;
}
