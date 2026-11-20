import type { AppApi } from '@shared/ipc/app-api';
import type { BrowserApi } from '@shared/ipc/browser-api';
import type { RendererApi } from '@shared/ipc/renderer-api';
import type { SettingsApi } from '@shared/ipc/settings-api';
import type { MailApi } from '@shared/ipc/mail-api';
import type { AccountsApi } from '@shared/ipc/accounts-api';

import { OrbitBridge } from './orbit-bridge';

/**
 * {@link OrbitBridge} over the API the preload exposed as `window.orbit`.
 */
export class PreloadOrbitBridge extends OrbitBridge {
  public readonly app: AppApi;
  public readonly browser: BrowserApi;
  public readonly settings: SettingsApi;
  public readonly mail: MailApi;
  public readonly accounts: AccountsApi;

  public constructor(api: RendererApi) {
    super();
    this.app = api.app;
    this.browser = api.browser;
    this.settings = api.settings;
    this.mail = api.mail;
    this.accounts = api.accounts;
  }
}
