import type { MenuCommandListener } from '../menus/menu-command-listener';
import type { AppInfo } from '../models/app-info';
import type { CopyTextRequest } from '../models/copy-text-request';
import type { ExternalUrlRequest } from '../models/external-url-request';
import type { Unsubscribe } from './unsubscribe';
import type { WindowMenuRequest } from '../popups/window-menu-request';

/**
 * What a window may ask about, or of, the app as a whole.
 */
export interface AppApi {
  /** Shows a menu over the window, web pages included; answers with the chosen item's id. */
  showMenu(request: WindowMenuRequest): Promise<string | undefined>;
  getInfo(): Promise<AppInfo>;
  openExternal(request: ExternalUrlRequest): Promise<boolean>;
  copyText(request: CopyTextRequest): Promise<boolean>;
  /** Opens the folder of licences that comes with Orbit. */
  showLicences(): Promise<boolean>;
  /** Hears the application menu's contributed items (Go, Settings, New Message) sent to this window. */
  onMenuCommand(listener: MenuCommandListener): Unsubscribe;
}
