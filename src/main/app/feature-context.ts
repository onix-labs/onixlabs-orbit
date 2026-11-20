import type { AppInfo } from '@shared/models/app-info';

import type { ActionRegistry } from '../actions/action-registry';
import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { AppLogger } from '../logging/app-logger';
import type { SecretStore } from '../secrets/secret-store';
import type { SettingsStore } from '../settings/settings-store';
import type { Database } from '../storage/database';
import type { WebSessions } from '../web/web-sessions';
import type { AppWindows } from '../windows/app-windows';

/**
 * What every part's module is given when it starts. Parts talk to each other only through actions
 * (`actions`) and web sessions (`webSessions`), never by importing each other.
 */
export interface FeatureContext {
  readonly appInfo: AppInfo;
  readonly userDataPath: string;
  readonly database: Database;
  readonly settings: SettingsStore;
  readonly secrets: SecretStore;
  readonly ipc: IpcRegistry;
  readonly events: EventPublisher;
  readonly actions: ActionRegistry;
  readonly webSessions: WebSessions;
  readonly windows: AppWindows;
  readonly logger: AppLogger;
}
