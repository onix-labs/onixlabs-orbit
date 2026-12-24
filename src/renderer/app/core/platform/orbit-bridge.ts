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

/**
 * The window's only way to the operating system. Components and stores depend on this abstraction;
 * the app provides the preload's API, and tests and the browser preview provide an in-memory one.
 */
export abstract class OrbitBridge implements RendererApi {
  public abstract readonly app: AppApi;
  public abstract readonly browser: BrowserApi;
  public abstract readonly settings: SettingsApi;
  public abstract readonly downloads: DownloadsApi;
  public abstract readonly dock: DockApi;
  public abstract readonly notes: NotesApi;
  public abstract readonly todos: TodosApi;
  public abstract readonly ai: AiApi;
  public abstract readonly mail: MailApi;
  public abstract readonly accounts: AccountsApi;
  public abstract readonly calendar: CalendarApi;
  public abstract readonly backup: BackupApi;
  public abstract readonly media: MediaApi;
  public abstract readonly updates: UpdatesApi;
}
