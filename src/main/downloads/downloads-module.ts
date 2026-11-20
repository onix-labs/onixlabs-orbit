import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { app } from 'electron';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import type { Migration } from '../storage/migration';
import type { WebSessionEntry } from '../web/web-session-entry';
import { downloadMigrations } from './download-migrations';
import { DownloadManager } from './download-manager';
import { DownloadSettingsStore } from './download-settings-store';
import { DownloadStore } from './download-store';
import { DownloadsHandlers } from './downloads-handlers';
import { ElectronDownloadFiles } from './electron-download-files';
import { ElectronDownloadNotifier } from './electron-download-notifier';
import { ElectronDownloadSession } from './electron-download-session';
import { ElectronFolderPicker } from './electron-folder-picker';
import { ElectronWindowFocus } from './electron-window-focus';
import { PublishingDownloadReporter } from './publishing-download-reporter';
import { SystemClock } from './system-clock';

/**
 * The downloads part: every web session's downloads, their history and their settings.
 */
export class DownloadsModule extends FeatureModule {
  public readonly name: string = 'downloads';
  public readonly migrations: ReadonlyArray<Migration> = downloadMigrations;
  private manager: DownloadManager | undefined = undefined;

  public async start(context: FeatureContext): Promise<void> {
    const settings: DownloadSettingsStore = new DownloadSettingsStore(
      context.database,
      await this.defaultFolder(context.userDataPath),
    );
    await settings.load();
    const manager: DownloadManager = new DownloadManager({
      store: new DownloadStore(context.database),
      settings,
      files: new ElectronDownloadFiles(),
      notifier: new ElectronDownloadNotifier(),
      focus: new ElectronWindowFocus(),
      reporter: new PublishingDownloadReporter(context.events),
      clock: new SystemClock(),
      ids: (): string => randomUUID(),
      logger: context.logger,
    });
    await manager.restore();
    this.manager = manager;
    context.webSessions.onRegistered((entry: WebSessionEntry): void => {
      manager.attach({ session: new ElectronDownloadSession(entry.session), kind: entry.kind, label: entry.label });
    });
    new DownloadsHandlers(manager, settings, new ElectronFolderPicker(), context.events).register(context.ipc);
  }

  public override async stop(): Promise<void> {
    await this.manager?.stop();
  }

  // End-to-end tests run against a throwaway data folder (see `Application`); their downloads go
  // inside it rather than into the user's own Downloads. Only honoured unpackaged.
  private async defaultFolder(userDataPath: string): Promise<string> {
    const testFolder: string | undefined = process.env['ORBIT_USER_DATA_DIR'];
    if (app.isPackaged || testFolder === undefined || testFolder === '') {
      return app.getPath('downloads');
    }
    const folder: string = join(userDataPath, 'Downloads');
    await mkdir(folder, { recursive: true });
    return folder;
  }
}
