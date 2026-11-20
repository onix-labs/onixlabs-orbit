import type { AppApi } from './app-api';
import type { BrowserApi } from './browser-api';
import type { NotesApi } from './notes-api';
import type { SettingsApi } from './settings-api';

/**
 * Everything the preload exposes to a window, as `window.orbit`. The only way a window reaches the
 * operating system.
 */
export interface RendererApi {
  readonly app: AppApi;
  readonly browser: BrowserApi;
  readonly settings: SettingsApi;
  readonly notes: NotesApi;
}
