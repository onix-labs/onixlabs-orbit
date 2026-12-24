import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import type { AppInfo } from '@shared/models/app-info';
import { isPlatformName } from '@shared/models/is-platform-name';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import { PlatformName } from '@shared/models/platform-name';
import { app, BrowserWindow, nativeTheme, session } from 'electron';

import { ActionRegistry } from '../actions/action-registry';
import type { BackupService } from '../backup/backup-service';
import type { DataPaths } from '../backup/data-paths';
import { ElectronClipboardWriter } from '../browser/window/electron-clipboard-writer';
import { dataPathsIn } from '../backup/data-paths-in';
import { DataSafety } from '../backup/data-safety';
import { groupActionsByPart } from '../actions/group-actions-by-part';
import { OrbitEvents } from '../events/orbit-events';
import { ElectronIpcMainPort } from '../ipc/electron-ipc-main-port';
import { ElectronRendererBroadcaster } from '../ipc/electron-renderer-broadcaster';
import { EventPublisher } from '../ipc/event-publisher';
import { AppHandlers } from '../ipc/handlers/app-handlers';
import { SettingsHandlers } from '../ipc/handlers/settings-handlers';
import { IpcRegistry } from '../ipc/ipc-registry';
import { TrustedSenderPolicy } from '../ipc/trusted-sender-policy';
import { AppLogger } from '../logging/app-logger';
import { ConsoleLogSink } from '../logging/console-log-sink';
import { FileLogSink } from '../logging/file-log-sink';
import { LogLevel } from '../logging/log-level';
import { AppMenuExtensions } from '../menus/app-menu-extensions';
import { shellMenuExtensions } from '../menus/shell-menu-extensions';
import type { LogSink } from '../logging/log-sink';
import { AppProtocol } from '../protocol/app-protocol';
import { SafeStorageEncryption } from '../secrets/safe-storage-encryption';
import { SecretStore } from '../secrets/secret-store';
import { appOrigin } from '../security/app-origin';
import { AppSecurity } from '../security/app-security';
import { buildContentSecurityPolicy } from '../security/build-content-security-policy';
import { devServerOrigin } from '../security/dev-server-origin';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import { ShellExternalOpener } from '../security/shell-external-opener';
import { SettingsStore } from '../settings/settings-store';
import type { Database } from '../storage/database';
import { isEmptyDatabase } from '../storage/is-empty-database';
import type { Migration } from '../storage/migration';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { WorkerDatabase } from '../storage/worker-database';
import { WebSessions } from '../web/web-sessions';
import { AppWindows } from '../windows/app-windows';
import { AppBadgeTotals } from '../dock/app-badge-totals';
import { ElectronAppBadge } from '../dock/electron-app-badge';
import { windowBackgroundFor } from '../windows/window-background-for';
import { WindowFactory } from '../windows/window-factory';
import { ElectronDefaultApps } from '../system/electron-default-apps';
import { IncomingFiles } from '../system/incoming-files';
import { IncomingLinks } from '../system/incoming-links';
import { AccountsSlot } from './accounts-slot';
import { AttachmentsSlot } from './attachments-slot';
import type { FeatureContext } from './feature-context';
import type { FeatureModule } from './feature-module';
import { createFeatureModules } from './feature-modules';
import { ElectronLicencesFolder } from './electron-licences-folder';
import { ElectronMenuBarHost } from './electron-menu-bar-host';
import { MenuBarPresence } from './menu-bar-presence';
import { QuitEnding } from './quit-ending';
import { themeSourceFor } from './theme-source-for';

// How long quitting waits for the parts to stop, and then for the windows' last saves.
const stopTimeout: number = 5000;

/**
 * Orbit's composition root: builds every main-process service in order and opens the first window.
 */
export class Application {
  private readonly usesDevServer: boolean = !app.isPackaged && process.argv.includes('--dev-server');
  private readonly logger: AppLogger = this.createLogger();
  private database: Database | undefined = undefined;
  private ipc: IpcRegistry | undefined = undefined;
  private windows: AppWindows | undefined = undefined;
  private menuBar: MenuBarPresence | undefined = undefined;
  private readonly modules: ReadonlyArray<FeatureModule> = createFeatureModules();
  /** Set once the parts have stopped, after which quitting goes ahead. */
  private hasStopped: boolean = false;
  private stopping: Promise<void> | undefined = undefined;
  /** Set once the database has closed, after the windows have gone. */
  private hasClosed: boolean = false;
  private closing: Promise<void> | undefined = undefined;
  private readonly quitEnding: QuitEnding = new QuitEnding((): void => {
    app.quit();
  });
  private readonly incomingLinks: IncomingLinks = new IncomingLinks(this.logger);
  private readonly incomingFiles: IncomingFiles = new IncomingFiles(this.logger);

  public async start(): Promise<void> {
    this.useTestDataFolder();
    // Every renderer is sandboxed. The one exception is an unpackaged run started with --no-sandbox:
    // the end-to-end suite in a Linux container, where Chromium's sandbox cannot be set up and the
    // forced sandbox stops every child process starting. A released app never honours the switch.
    if (app.isPackaged || !process.argv.includes('--no-sandbox')) {
      app.enableSandbox();
    }
    AppProtocol.registerScheme();
    if (!app.requestSingleInstanceLock()) {
      app.quit();
      return;
    }
    this.watchProcess();
    this.listenForLinks();
    await app.whenReady();

    const dataPaths: DataPaths = dataPathsIn(app.getPath('userData'));
    const dataSafety: DataSafety = new DataSafety(dataPaths, this.logger, this.isTestRun());
    if (!(await dataSafety.prepare())) {
      app.quit();
      return;
    }
    const database: Database = WorkerDatabase.open(join(__dirname, 'sqlite-worker.js'), dataPaths.databasePath);
    this.database = database;
    const isFirstStart: boolean = await isEmptyDatabase(database);
    const migrations: ReadonlyArray<Migration> = [
      ...orbitMigrations,
      ...this.modules.flatMap((module: FeatureModule): ReadonlyArray<Migration> => module.migrations),
    ];
    const backups: BackupService = await dataSafety.start(database, migrations);
    const applied: number = await new Migrator(database, migrations).migrate();
    this.logger.info('storage', `The database has ${String(applied)} migrations applied.`);

    const settings: SettingsStore = new SettingsStore(database);
    this.applyColorScheme(await settings.load());
    if (isFirstStart && this.offersSetup()) {
      await settings.update({ isSetupDone: false });
    }
    settings.onChanged((changed: OrbitSettings): void => {
      this.applyColorScheme(changed);
    });
    const trustedOrigins: ReadonlyArray<string> = this.usesDevServer ? [appOrigin, devServerOrigin] : [appOrigin];
    new AppSecurity(trustedOrigins, this.logger).install(session.defaultSession);
    new AppProtocol(join(__dirname, '..', 'renderer', 'browser'), buildContentSecurityPolicy([])).handle();

    const ipc: IpcRegistry = new IpcRegistry(
      new ElectronIpcMainPort(),
      new TrustedSenderPolicy(trustedOrigins),
      this.logger,
    );
    this.ipc = ipc;
    const events: EventPublisher = new EventPublisher(new ElectronRendererBroadcaster());
    const appInfo: AppInfo = this.appInfo();
    new AppHandlers(
      appInfo,
      new ExternalUrlPolicy(),
      new ShellExternalOpener(),
      new ElectronClipboardWriter(),
      new ElectronLicencesFolder(),
    ).register(ipc);
    new SettingsHandlers(settings, events).register(ipc);
    dataSafety.register(backups, ipc, events);

    const windows: AppWindows = new AppWindows(
      new WindowFactory(join(__dirname, 'preload.js')),
      this.usesDevServer ? `${devServerOrigin}/` : `${appOrigin}/`,
      (): string => windowBackgroundFor(settings.settings.colorScheme, nativeTheme.shouldUseDarkColors),
    );
    this.windows = windows;
    const context: FeatureContext = {
      appInfo,
      userDataPath: app.getPath('userData'),
      database,
      settings,
      secrets: new SecretStore(database, new SafeStorageEncryption()),
      ipc,
      events,
      actions: new ActionRegistry(),
      orbitEvents: new OrbitEvents((error: unknown): void => {
        this.logger.error('events', 'An event listener failed.', error);
      }),
      accounts: new AccountsSlot(),
      attachments: new AttachmentsSlot(),
      webSessions: new WebSessions(),
      menu: new AppMenuExtensions(),
      windows,
      badges: new AppBadgeTotals(new ElectronAppBadge()),
      incomingLinks: this.incomingLinks,
      incomingFiles: this.incomingFiles,
      defaultApps: new ElectronDefaultApps(),
      quitEnding: this.quitEnding,
      logger: this.logger,
    };
    for (const module of this.modules) {
      await module.start(context);
      this.logger.debug('app', `Started ${module.name}.`);
    }
    this.logActions(context.actions);
    this.addShellMenuItems(context.menu);

    const menuBar: MenuBarPresence = new MenuBarPresence(new ElectronMenuBarHost(this.logger), {
      openWindow: (): void => {
        void this.showWindow();
      },
      quit: (): void => {
        app.quit();
      },
    });
    this.menuBar = menuBar;
    windows.onOpened((): void => {
      menuBar.windowOpened();
    });
    this.applyMenuBar(settings.settings);
    settings.onChanged((changed: OrbitSettings): void => {
      this.applyMenuBar(changed);
    });

    await windows.open();
    this.incomingLinks.ready();
    this.incomingFiles.ready();
    // Started again: with links or files (another app's, on Windows and Linux), open them; else a
    // window.
    app.on('second-instance', (_event: Electron.Event, argv: ReadonlyArray<string>): void => {
      const links: number = this.incomingLinks.receiveArguments(argv.slice(1));
      const files: number = this.incomingFiles.receiveArguments(argv.slice(1));
      if (links + files === 0) {
        void this.openWindow();
      }
    });
    app.on('activate', (): void => {
      if (BrowserWindow.getAllWindows().length === 0) {
        void this.openWindow();
      }
    });
    app.on('window-all-closed', (): void => {
      if (menuBar.lastWindowClosed()) {
        app.quit();
      }
    });
    // Quitting waits for the parts to stop (to write what they hold), but no longer than a few
    // seconds: a stuck part must not keep Orbit from quitting.
    app.on('before-quit', (event: Electron.Event): void => {
      if (this.hasStopped) {
        return;
      }
      event.preventDefault();
      this.stopping ??= this.within(
        stopTimeout,
        async (): Promise<void> => this.stop(),
        'every part had stopped',
      ).finally((): void => {
        this.hasStopped = true;
        app.quit();
      });
    });
    // Then the windows close, and send what they still hold as they go (the open note's last
    // typing). The database stays open for those saves, and closes once they are written.
    app.on('will-quit', (event: Electron.Event): void => {
      if (this.hasClosed) {
        return;
      }
      event.preventDefault();
      this.closing ??= this.within(
        stopTimeout,
        async (): Promise<void> => this.close(),
        'the last saves were written',
      ).finally((): void => {
        this.hasClosed = true;
        this.quitEnding.finish();
      });
    });
  }

  // Links and files can arrive before Orbit is ready (macOS sends the one that launched it at once),
  // so they are listened for first and held until the parts can take them. `open-file` is a file
  // opened from Finder or dropped on Orbit's icon in the Dock.
  private listenForLinks(): void {
    app.on('open-url', (event: Electron.Event, url: string): void => {
      event.preventDefault();
      this.incomingLinks.receive(url);
    });
    app.on('open-file', (event: Electron.Event, path: string): void => {
      event.preventDefault();
      this.incomingFiles.receive(path);
    });
    if (process.platform !== 'darwin') {
      this.incomingLinks.receiveArguments(process.argv.slice(1));
      this.incomingFiles.receiveArguments(process.argv.slice(1));
    }
  }

  private async openWindow(): Promise<void> {
    await this.windows?.open();
  }

  // From the menu bar: brings back a window that is already open, and only opens one when none is.
  private async showWindow(): Promise<void> {
    const open: BrowserWindow | undefined = BrowserWindow.getAllWindows().find(
      (window: BrowserWindow): boolean => !window.isDestroyed() && window.getParentWindow() === null,
    );
    if (open === undefined) {
      await this.openWindow();
    } else {
      open.show();
    }
    app.focus({ steal: true });
  }

  // A menu bar icon that cannot be made (a Linux desktop with no tray) must not stop Orbit starting.
  private applyMenuBar(settings: OrbitSettings): void {
    try {
      this.menuBar?.apply(settings);
    } catch (error: unknown) {
      this.logger.warn('app', 'The menu bar icon could not be set up.', error);
    }
  }

  // Agents are offered whatever is registered once every module has started, so a part whose
  // actions went missing (a failed start, a forgotten line) shows up here rather than as a quiet
  // gap in what the assistant can do.
  private logActions(actions: ActionRegistry): void {
    for (const [part, names] of groupActionsByPart(actions.list())) {
      if (names.length === 0) {
        this.logger.warn('actions', `The ${part} part registered no actions for agents.`);
      } else {
        this.logger.debug('actions', `${part}: ${names.join(', ')}`);
      }
    }
  }

  // Added once the browser has reserved its own shortcuts, so a clash is caught rather than hidden.
  private addShellMenuItems(menu: AppMenuExtensions): void {
    for (const extension of shellMenuExtensions) {
      try {
        menu.add(extension);
      } catch (error: unknown) {
        this.logger.warn('menu', `Left "${extension.label}" out of the application menu.`, error);
      }
    }
  }

  private applyColorScheme(settings: OrbitSettings): void {
    nativeTheme.themeSource = themeSourceFor(settings);
  }

  private appInfo(): AppInfo {
    const platform: PlatformName = isPlatformName(process.platform) ? process.platform : PlatformName.Linux;
    return { name: app.getName(), version: app.getVersion(), platform, isPackaged: app.isPackaged };
  }

  private createLogger(): AppLogger {
    const sinks: Array<LogSink> = [new ConsoleLogSink()];
    if (app.isPackaged) {
      sinks.push(new FileLogSink(join(app.getPath('logs'), 'orbit.log')));
    }
    return new AppLogger(sinks, app.isPackaged ? LogLevel.Info : LogLevel.Debug);
  }

  /** Whether this is an unpackaged run against a test data folder: the end-to-end tests. */
  private isTestRun(): boolean {
    const folder: string | undefined = process.env['ORBIT_USER_DATA_DIR'];
    return !app.isPackaged && folder !== undefined && folder !== '';
  }

  /** Whether a first start opens on the setup wizard: always, but for tests that don't ask for it. */
  private offersSetup(): boolean {
    return !this.isTestRun() || process.env['ORBIT_SHOW_SETUP'] === '1';
  }

  // End-to-end tests run each launch against a throwaway folder. Only honoured unpackaged, so a
  // released app can never be pointed at another folder by its environment. The Downloads folder
  // moves inside it too, so neither downloads nor saved mail attachments reach the user's own.
  private useTestDataFolder(): void {
    const folder: string | undefined = process.env['ORBIT_USER_DATA_DIR'];
    if (!app.isPackaged && folder !== undefined && folder !== '') {
      app.setPath('userData', folder);
      const downloads: string = join(folder, 'Downloads');
      // Electron refuses a path that does not exist yet.
      mkdirSync(downloads, { recursive: true });
      app.setPath('downloads', downloads);
    }
  }

  private watchProcess(): void {
    process.on('unhandledRejection', (reason: unknown): void => {
      this.logger.error('process', 'A promise was rejected and nothing handled it.', reason);
    });
    process.on('uncaughtException', (error: Error): void => {
      this.logger.error('process', 'An exception was thrown and nothing caught it.', error);
    });
  }

  /**
   * Runs a step of quitting, but no longer than given.
   * @param milliseconds How long it may take.
   * @param step The step.
   * @param done What the step finishes, for the log: "Quit before …".
   */
  private async within(milliseconds: number, step: () => Promise<void>, done: string): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined = undefined;
    const timeout: Promise<void> = new Promise<void>((resolve: () => void): void => {
      timer = setTimeout((): void => {
        this.logger.warn('app', `Quit before ${done} (after ${String(milliseconds)} ms).`);
        resolve();
      }, milliseconds);
    });
    try {
      await Promise.race([
        step().catch((error: unknown): void => {
          this.logger.error('app', `Quit before ${done}.`, error);
        }),
        timeout,
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  private async stop(): Promise<void> {
    this.menuBar?.dispose();
    await Promise.all(this.modules.map(async (module: FeatureModule): Promise<void> => module.stop()));
  }

  // Once the windows have gone: what they sent as they closed is written, then the log and the
  // database close.
  private async close(): Promise<void> {
    await this.ipc?.settled();
    await this.logger.flush();
    await this.database?.close();
    this.database = undefined;
  }
}
