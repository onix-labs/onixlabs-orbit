import type { AiApi } from './ai-api';
import type { AppApi } from './app-api';
import type { BrowserApi } from './browser-api';
import type { DockApi } from './dock-api';
import type { NotesApi } from './notes-api';
import type { CalendarApi } from './calendar-api';
import type { SettingsApi } from './settings-api';
import type { DownloadsApi } from './downloads-api';
import type { TodosApi } from './todos-api';
import type { MailApi } from './mail-api';
import type { AccountsApi } from './accounts-api';
import type { BackupApi } from './backup-api';
import type { MediaApi } from './media-api';
import type { UpdatesApi } from './updates-api';

/**
 * Everything the preload exposes to a window, as `window.orbit`. The only way a window reaches the
 * operating system.
 */
export interface RendererApi {
  readonly app: AppApi;
  readonly browser: BrowserApi;
  readonly settings: SettingsApi;
  readonly downloads: DownloadsApi;
  readonly dock: DockApi;
  readonly notes: NotesApi;
  readonly todos: TodosApi;
  readonly ai: AiApi;
  readonly mail: MailApi;
  readonly accounts: AccountsApi;
  readonly calendar: CalendarApi;
  readonly backup: BackupApi;
  readonly media: MediaApi;
  readonly updates: UpdatesApi;
}
