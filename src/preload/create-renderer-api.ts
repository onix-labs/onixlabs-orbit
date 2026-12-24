import type { RendererApi } from '@shared/ipc/renderer-api';

import { createAiApi } from './create-ai-api';
import { createAppApi } from './create-app-api';
import { createBrowserApi } from './create-browser-api';
import { createDockApi } from './create-dock-api';
import { createNotesApi } from './create-notes-api';
import { createCalendarApi } from './create-calendar-api';
import { createSettingsApi } from './create-settings-api';
import { createDownloadsApi } from './create-downloads-api';
import { createTodosApi } from './create-todos-api';
import { createMailApi } from './create-mail-api';
import { createAccountsApi } from './create-accounts-api';
import { createBackupApi } from './create-backup-api';
import { createMediaApi } from './create-media-api';
import { createUpdatesApi } from './create-updates-api';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Builds the API the preload exposes as `window.orbit`: one part per area, each one method per
 * contract, and nothing else.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createRendererApi(port: IpcRendererPort): RendererApi {
  return {
    app: createAppApi(port),
    browser: createBrowserApi(port),
    settings: createSettingsApi(port),
    downloads: createDownloadsApi(port),
    dock: createDockApi(port),
    notes: createNotesApi(port),
    todos: createTodosApi(port),
    ai: createAiApi(port),
    mail: createMailApi(port),
    accounts: createAccountsApi(port),
    calendar: createCalendarApi(port),
    backup: createBackupApi(port),
    media: createMediaApi(port),
    updates: createUpdatesApi(port),
  };
}
