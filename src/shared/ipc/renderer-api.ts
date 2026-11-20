import type { AppApi } from './app-api';
import type { BrowserApi } from './browser-api';
import type { SettingsApi } from './settings-api';
import type { MailApi } from './mail-api';
import type { AccountsApi } from './accounts-api';

/**
 * Everything the preload exposes to a window, as `window.orbit`. The only way a window reaches the
 * operating system.
 */
export interface RendererApi {
  readonly app: AppApi;
  readonly browser: BrowserApi;
  readonly settings: SettingsApi;
  readonly mail: MailApi;
  readonly accounts: AccountsApi;
}
