import { randomUUID } from 'node:crypto';

import { app, type Session } from 'electron';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import type { Migration } from '../storage/migration';
import type { WebSessionEntry } from '../web/web-session-entry';
import type { AttachedDownloadSession } from './attached-download-session';
import { downloadMigrations } from './download-migrations';
import { DownloadManager } from './download-manager';
import { DownloadSettingsStore } from './download-settings-store';
import { DownloadStore } from './download-store';
import { DownloadsHandlers } from './downloads-handlers';
import { ElectronDownloadConfirmer } from './electron-download-confirmer';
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
      // The system's Downloads folder; the end-to-end tests move it into their throwaway folder.
      app.getPath('downloads'),
    );
    await settings.load();
    const manager: DownloadManager = new DownloadManager({
      store: new DownloadStore(context.database),
      settings,
      files: new ElectronDownloadFiles(),
      confirmer: new ElectronDownloadConfirmer(),
      notifier: new ElectronDownloadNotifier(),
      focus: new ElectronWindowFocus(),
      reporter: new PublishingDownloadReporter(context.events),
      clock: new SystemClock(),
      ids: (): string => randomUUID(),
      logger: context.logger,
    });
    await manager.restore();
    this.manager = manager;
    const attached: Map<Session, AttachedDownloadSession> = new Map<Session, AttachedDownloadSession>();
    context.webSessions.onRegistered((entry: WebSessionEntry): void => {
      const session: AttachedDownloadSession = {
        session: new ElectronDownloadSession(entry.session),
        kind: entry.kind,
        label: entry.label,
      };
      attached.set(entry.session, session);
      manager.attach(session);
    });
    // A private window closed or a docked app removed: a private window's downloads go with it.
    context.webSessions.onUnregistered((entry: WebSessionEntry): void => {
      const session: AttachedDownloadSession | undefined = attached.get(entry.session);
      attached.delete(entry.session);
      if (session !== undefined) {
        manager.detach(session);
      }
    });
    new DownloadsHandlers(manager, settings, new ElectronFolderPicker(), context.events).register(context.ipc);
  }

  public override async stop(): Promise<void> {
    await this.manager?.stop();
  }
}
