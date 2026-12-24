import type { AppApi } from '@shared/ipc/app-api';
import type { SettingsApi } from '@shared/ipc/settings-api';
import type { SettingsChangedListener } from '@shared/ipc/settings-changed-listener';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { MenuCommand } from '@shared/menus/menu-command';
import type { MenuCommandListener } from '@shared/menus/menu-command-listener';
import type { AppInfo } from '@shared/models/app-info';
import type { CopyTextRequest } from '@shared/models/copy-text-request';
import { defaultSettings } from '@shared/models/default-settings';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import { PlatformName } from '@shared/models/platform-name';
import type { SettingsUpdate } from '@shared/models/settings-update';
import type { WindowMenuRequest } from '@shared/popups/window-menu-request';

import { OrbitBridge } from './orbit-bridge';
import { PreviewAi } from './preview-ai';
import { PreviewBrowser } from './preview-browser';
import { PreviewDownloads } from './preview-downloads';
import { PreviewDock } from './preview-dock';
import { PreviewNotes } from './preview-notes';
import { PreviewTodos } from './preview-todos';
import { PreviewMail } from './preview-mail';
import { PreviewAccounts } from './preview-accounts';
import { PreviewCalendar } from './preview-calendar';
import { PreviewBackup } from './preview-backup';
import { PreviewMedia } from './preview-media';
import { PreviewUpdates } from './preview-updates';

/**
 * An in-memory {@link OrbitBridge}, used by unit tests and when the window is opened in an
 * ordinary browser (`ng serve` without Electron), where there is no preload.
 */
export class PreviewOrbitBridge extends OrbitBridge {
  public readonly openedLinks: Array<string> = [];
  /** What was put on the clipboard, in order. */
  public readonly copiedTexts: Array<string> = [];
  /** How often the licences were opened. */
  public licencesShown: number = 0;

  private current: OrbitSettings = defaultSettings;
  private readonly listeners: Set<SettingsChangedListener> = new Set<SettingsChangedListener>();
  private readonly menuListeners: Set<MenuCommandListener> = new Set<MenuCommandListener>();

  /** What the preview's menus answer: set it in a test to choose an item. */
  public menuChoice: string | undefined = undefined;

  public readonly app: AppApi = {
    showMenu: async (_request: WindowMenuRequest): Promise<string | undefined> => Promise.resolve(this.menuChoice),
    getInfo: async (): Promise<AppInfo> =>
      Promise.resolve({ name: 'Orbit', version: '0.0.0-preview', platform: PlatformName.Mac, isPackaged: false }),
    openExternal: async (request: ExternalUrlRequest): Promise<boolean> => {
      this.openedLinks.push(request.url);
      return Promise.resolve(true);
    },
    copyText: async (request: CopyTextRequest): Promise<boolean> => {
      this.copiedTexts.push(request.text);
      return Promise.resolve(true);
    },
    showLicences: async (): Promise<boolean> => {
      this.licencesShown += 1;
      return Promise.resolve(true);
    },
    onMenuCommand: (listener: MenuCommandListener): Unsubscribe => {
      this.menuListeners.add(listener);
      return (): void => {
        this.menuListeners.delete(listener);
      };
    },
  };

  public readonly browser: PreviewBrowser = new PreviewBrowser();
  public readonly mail: PreviewMail = new PreviewMail();
  public readonly accounts: PreviewAccounts = new PreviewAccounts();

  public readonly downloads: PreviewDownloads = new PreviewDownloads();
  public readonly dock: PreviewDock = new PreviewDock();
  public readonly notes: PreviewNotes = new PreviewNotes();
  public readonly todos: PreviewTodos = new PreviewTodos();
  public readonly ai: PreviewAi = new PreviewAi();

  public readonly calendar: PreviewCalendar = new PreviewCalendar();
  public readonly backup: PreviewBackup = new PreviewBackup();
  public readonly media: PreviewMedia = new PreviewMedia();
  public readonly updates: PreviewUpdates = new PreviewUpdates();

  public readonly settings: SettingsApi = {
    get: async (): Promise<OrbitSettings> => Promise.resolve(this.current),
    update: async (update: SettingsUpdate): Promise<OrbitSettings> => {
      this.current = {
        colorScheme: update.colorScheme ?? this.current.colorScheme,
        homePage: update.homePage ?? this.current.homePage,
        newTabShows: update.newTabShows ?? this.current.newTabShows,
        isSideStripShown: update.isSideStripShown ?? this.current.isSideStripShown,
        isAssistantPanelShown: update.isAssistantPanelShown ?? this.current.isAssistantPanelShown,
        assistantPanelWidth: update.assistantPanelWidth ?? this.current.assistantPanelWidth,
        hiddenParts: update.hiddenParts ?? this.current.hiddenParts,
        pagesFollowTheme: update.pagesFollowTheme ?? this.current.pagesFollowTheme,
        keepsRunningInMenuBar: update.keepsRunningInMenuBar ?? this.current.keepsRunningInMenuBar,
        opensAtLogin: update.opensAtLogin ?? this.current.opensAtLogin,
        updatesAutomatically: update.updatesAutomatically ?? this.current.updatesAutomatically,
        isSetupDone: update.isSetupDone ?? this.current.isSetupDone,
      };
      for (const listener of this.listeners) {
        listener(this.current);
      }
      return Promise.resolve(this.current);
    },
    onChanged: (listener: SettingsChangedListener): Unsubscribe => {
      this.listeners.add(listener);
      return (): void => {
        this.listeners.delete(listener);
      };
    },
  };

  /**
   * Acts as the application menu sending this window a command, for tests.
   * @param command The command.
   */
  public chooseMenuCommand(command: MenuCommand): void {
    for (const listener of this.menuListeners) {
      listener({ command });
    }
  }
}
