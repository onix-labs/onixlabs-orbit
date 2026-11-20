import { join } from 'node:path';

import { ColorScheme } from '@shared/models/color-scheme';
import type { AppInfo } from '@shared/models/app-info';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import { isPlatformName } from '@shared/models/is-platform-name';
import { PlatformName } from '@shared/models/platform-name';
import { app, type BrowserWindow, nativeTheme, session } from 'electron';

import { BrowserSession } from '../browser/browser-session';
import { BrowserWindows } from '../browser/browser-windows';
import { composeClientHints } from '../browser/compose-client-hints';
import { composeUserAgent } from '../browser/compose-user-agent';
import { TabIdSource } from '../browser/tab-id-source';
import type { UserAgentParts } from '../browser/user-agent-parts';
import { ElectronIpcMainPort } from '../ipc/electron-ipc-main-port';
import { ElectronRendererBroadcaster } from '../ipc/electron-renderer-broadcaster';
import { EventPublisher } from '../ipc/event-publisher';
import { AppHandlers } from '../ipc/handlers/app-handlers';
import { BrowserHandlers } from '../ipc/handlers/browser-handlers';
import { SettingsHandlers } from '../ipc/handlers/settings-handlers';
import { IpcRegistry } from '../ipc/ipc-registry';
import { TrustedSenderPolicy } from '../ipc/trusted-sender-policy';
import { AppLogger } from '../logging/app-logger';
import { ConsoleLogSink } from '../logging/console-log-sink';
import { FileLogSink } from '../logging/file-log-sink';
import { LogLevel } from '../logging/log-level';
import type { LogSink } from '../logging/log-sink';
import { AppProtocol } from '../protocol/app-protocol';
import { appOrigin } from '../security/app-origin';
import { AppSecurity } from '../security/app-security';
import { buildContentSecurityPolicy } from '../security/build-content-security-policy';
import { devServerOrigin } from '../security/dev-server-origin';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import { ShellExternalOpener } from '../security/shell-external-opener';
import { SettingsStore } from '../settings/settings-store';
import type { Database } from '../storage/database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { WorkerDatabase } from '../storage/worker-database';
import { WindowFactory } from '../windows/window-factory';

const searchUrl: string = 'https://duckduckgo.com/?q=%s';

/**
 * Orbit's composition root: builds every main-process service in order and opens the first window.
 */
export class Application {
  private readonly usesDevServer: boolean = !app.isPackaged && process.argv.includes('--dev-server');
  private readonly logger: AppLogger = this.createLogger();
  private database: Database | undefined = undefined;
  private windows: WindowFactory | undefined = undefined;

  public async start(): Promise<void> {
    this.useTestDataFolder();
    app.enableSandbox();
    AppProtocol.registerScheme();
    if (!app.requestSingleInstanceLock()) {
      app.quit();
      return;
    }
    this.watchProcess();
    await app.whenReady();

    const database: Database = WorkerDatabase.open(
      join(__dirname, 'sqlite-worker.js'),
      join(app.getPath('userData'), 'orbit.sqlite'),
    );
    this.database = database;
    const version: number = await new Migrator(database, orbitMigrations).migrate();
    this.logger.info('storage', `Database is at version ${String(version)}.`);

    const settings: SettingsStore = new SettingsStore(database);
    this.applyColorScheme(await settings.load());
    settings.onChanged((changed: OrbitSettings): void => {
      this.applyColorScheme(changed);
    });
    const trustedOrigins: ReadonlyArray<string> = this.usesDevServer ? [appOrigin, devServerOrigin] : [appOrigin];
    new AppSecurity(trustedOrigins, this.logger).install(session.defaultSession);
    new AppProtocol(join(__dirname, '..', 'renderer', 'browser'), buildContentSecurityPolicy([])).handle();
    this.registerIpc(trustedOrigins, settings);

    this.windows = new WindowFactory(join(__dirname, 'preload.js'));
    await this.openMainWindow();
    app.on('second-instance', (): void => {
      void this.openMainWindow();
    });
    app.on('activate', (): void => {
      void this.openMainWindow();
    });
    app.on('window-all-closed', (): void => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });
    app.on('before-quit', (): void => {
      void this.stop();
    });
  }

  private registerIpc(trustedOrigins: ReadonlyArray<string>, settings: SettingsStore): void {
    const registry: IpcRegistry = new IpcRegistry(
      new ElectronIpcMainPort(),
      new TrustedSenderPolicy(trustedOrigins),
      this.logger,
    );
    const events: EventPublisher = new EventPublisher(new ElectronRendererBroadcaster());
    new AppHandlers(this.appInfo(), new ExternalUrlPolicy(), new ShellExternalOpener()).register(registry);
    new SettingsHandlers(settings, events).register(registry);
    const identity: UserAgentParts = {
      chromiumVersion: process.versions.chrome,
      platform: process.platform,
      brandName: 'Orbit',
      brandVersion: app.getVersion(),
    };
    const browser: BrowserSession = new BrowserSession(
      composeUserAgent(identity),
      composeClientHints(identity),
      this.logger,
    );
    new BrowserHandlers(
      new BrowserWindows(
        browser.session,
        new TabIdSource(),
        (): string => settings.settings.homePage,
        searchUrl,
        events,
        this.logger,
      ),
    ).register(registry);
  }

  private async openMainWindow(): Promise<void> {
    if (this.windows === undefined) {
      return;
    }
    const window: BrowserWindow = this.windows.create({
      width: 1280,
      height: 820,
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#212529' : '#d8dde2',
    });
    window.once('ready-to-show', (): void => {
      window.show();
    });
    await window.loadURL(this.usesDevServer ? `${devServerOrigin}/` : `${appOrigin}/`);
  }

  private applyColorScheme(settings: OrbitSettings): void {
    nativeTheme.themeSource = settings.colorScheme === ColorScheme.System ? 'system' : settings.colorScheme;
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

  // End-to-end tests run each launch against a throwaway folder. Only honoured unpackaged, so a
  // released app can never be pointed at another folder by its environment.
  private useTestDataFolder(): void {
    const folder: string | undefined = process.env['ORBIT_USER_DATA_DIR'];
    if (!app.isPackaged && folder !== undefined && folder !== '') {
      app.setPath('userData', folder);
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

  private async stop(): Promise<void> {
    await this.logger.flush();
    await this.database?.close();
    this.database = undefined;
  }
}
