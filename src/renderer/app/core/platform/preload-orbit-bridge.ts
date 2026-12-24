import type { AiApi } from '@shared/ipc/ai-api';
import type { AppApi } from '@shared/ipc/app-api';
import type { BrowserApi } from '@shared/ipc/browser-api';
import type { DockApi } from '@shared/ipc/dock-api';
import type { NotesApi } from '@shared/ipc/notes-api';
import type { CalendarApi } from '@shared/ipc/calendar-api';
import type { RendererApi } from '@shared/ipc/renderer-api';
import type { SettingsApi } from '@shared/ipc/settings-api';
import type { DownloadsApi } from '@shared/ipc/downloads-api';
import type { TodosApi } from '@shared/ipc/todos-api';
import type { MailApi } from '@shared/ipc/mail-api';
import type { AccountsApi } from '@shared/ipc/accounts-api';
import type { BackupApi } from '@shared/ipc/backup-api';
import type { MediaApi } from '@shared/ipc/media-api';
import type { UpdatesApi } from '@shared/ipc/updates-api';

import { OrbitBridge } from './orbit-bridge';

/**
 * {@link OrbitBridge} over the API the preload exposed as `window.orbit`.
 */
export class PreloadOrbitBridge extends OrbitBridge {
  public readonly app: AppApi;
  public readonly browser: BrowserApi;
  public readonly settings: SettingsApi;
  public readonly downloads: DownloadsApi;
  public readonly dock: DockApi;
  public readonly notes: NotesApi;
  public readonly todos: TodosApi;
  public readonly ai: AiApi;
  public readonly mail: MailApi;
  public readonly accounts: AccountsApi;
  public readonly calendar: CalendarApi;
  public readonly backup: BackupApi;
  public readonly media: MediaApi;
  public readonly updates: UpdatesApi;

  public constructor(api: RendererApi) {
    super();
    this.app = api.app;
    this.browser = api.browser;
    this.settings = api.settings;
    this.downloads = api.downloads;
    this.dock = api.dock;
    this.notes = api.notes;
    this.todos = api.todos;
    this.ai = api.ai;
    this.mail = api.mail;
    this.accounts = api.accounts;
    this.calendar = api.calendar;
    this.backup = api.backup;
    this.media = api.media;
    this.updates = api.updates;
  }
}
