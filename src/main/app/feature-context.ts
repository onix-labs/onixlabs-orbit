import type { AppInfo } from '@shared/models/app-info';

import type { ActionRegistry } from '../actions/action-registry';
import type { OrbitEvents } from '../events/orbit-events';
import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { AppLogger } from '../logging/app-logger';
import type { AppMenuExtensions } from '../menus/app-menu-extensions';
import type { SecretStore } from '../secrets/secret-store';
import type { SettingsStore } from '../settings/settings-store';
import type { Database } from '../storage/database';
import type { WebSessions } from '../web/web-sessions';
import type { AccountsSlot } from './accounts-slot';
import type { AttachmentsSlot } from './attachments-slot';
import type { QuitEnding } from './quit-ending';
import type { AppWindows } from '../windows/app-windows';
import type { AppBadgeTotals } from '../dock/app-badge-totals';
import type { DefaultApps } from '../system/default-apps';
import type { IncomingFiles } from '../system/incoming-files';
import type { IncomingLinks } from '../system/incoming-links';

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
  /** What happened in each part; agents listen here. */
  readonly orbitEvents: OrbitEvents;
  /**
   * The connected accounts. Provided by the mail module (which owns sign-in) through
   * `provideAccounts`; parts that start later read it from here.
   */
  readonly accounts: AccountsSlot;
  /**
   * The store of attached files. Provided by the notes module, which owns it, through `provide`;
   * other parts (to-dos) read it when they attach, open or tidy files.
   */
  readonly attachments: AttachmentsSlot;
  readonly webSessions: WebSessions;
  /** Where parts add items to the application menu, which the browser owns. */
  readonly menu: AppMenuExtensions;
  readonly windows: AppWindows;
  /** The badge on Orbit's icon; each part that counts something unread takes a share. */
  readonly badges: AppBadgeTotals;
  /** Links other apps hand Orbit; each part takes the schemes it handles (`https:`, `mailto:`). */
  readonly incomingLinks: IncomingLinks;
  /** Files the user opens with Orbit from Finder or the Dock; each part takes the kinds it opens. */
  readonly incomingFiles: IncomingFiles;
  /** Whether Orbit is the computer's app for a kind of link, and making it so. */
  readonly defaultApps: DefaultApps;
  /** The last step of quitting, which updates replace to restart into a newer Orbit. */
  readonly quitEnding: QuitEnding;
  readonly logger: AppLogger;
}
