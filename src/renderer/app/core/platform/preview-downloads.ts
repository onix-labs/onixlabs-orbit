import { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadCommandRequest } from '@shared/downloads/download-command-request';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadEntryListener } from '@shared/downloads/download-entry-listener';
import type { DownloadList } from '@shared/downloads/download-list';
import type { DownloadListListener } from '@shared/downloads/download-list-listener';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { DownloadSettingsListener } from '@shared/downloads/download-settings-listener';
import type { DownloadSettingsUpdate } from '@shared/downloads/download-settings-update';
import { DownloadState } from '@shared/downloads/download-state';
import { isFinishedDownload } from '@shared/downloads/is-finished-download';
import type { DownloadsApi } from '@shared/ipc/downloads-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

/**
 * In-memory downloads for {@link PreviewOrbitBridge}: nothing is fetched, but the list, the commands
 * and the settings behave as they do in the app. Tests add downloads with {@link add}, and raise the
 * main process's events with {@link change} and {@link warn}.
 */
export class PreviewDownloads implements DownloadsApi {
  public readonly commands: Array<DownloadCommandRequest> = [];
  public resumeOffer: ReadonlyArray<DownloadEntry> = [];

  private entries: Array<DownloadEntry> = [];
  private settings: DownloadSettings = {
    folder: '/Users/preview/Downloads',
    askWhereToSave: false,
    openSafeFilesWhenDone: false,
  };
  private nextFolder: number = 1;
  private readonly entryListeners: Set<DownloadEntryListener> = new Set<DownloadEntryListener>();
  private readonly listListeners: Set<DownloadListListener> = new Set<DownloadListListener>();
  private readonly dangerListeners: Set<DownloadEntryListener> = new Set<DownloadEntryListener>();
  private readonly settingsListeners: Set<DownloadSettingsListener> = new Set<DownloadSettingsListener>();

  /** Adds a download, as if a page had started it. */
  public add(entry: DownloadEntry): void {
    this.entries = [entry, ...this.entries.filter((existing: DownloadEntry): boolean => existing.id !== entry.id)];
  }

  /** Reports a change to a download, as the main process does. */
  public change(entry: DownloadEntry): void {
    this.entries = this.entries.map((existing: DownloadEntry): DownloadEntry =>
      existing.id === entry.id ? entry : existing,
    );
    for (const listener of this.entryListeners) {
      listener(entry);
    }
  }

  /** Holds a dangerous file and asks this window to warn about it, as the main process does. */
  public warn(entry: DownloadEntry): void {
    this.add(entry);
    this.change(entry);
    for (const listener of this.dangerListeners) {
      listener(entry);
    }
  }

  public async list(): Promise<DownloadList> {
    return Promise.resolve(this.current());
  }

  public async run(request: DownloadCommandRequest): Promise<DownloadList> {
    this.commands.push(request);
    const entry: DownloadEntry | undefined = this.entries.find(
      (candidate: DownloadEntry): boolean => candidate.id === request.id,
    );
    if (entry !== undefined) {
      this.apply(entry, request.command);
    }
    return Promise.resolve(this.current());
  }

  public async clearFinished(): Promise<DownloadList> {
    this.entries = this.entries.filter((entry: DownloadEntry): boolean => !isFinishedDownload(entry));
    return Promise.resolve(this.listChanged());
  }

  public async takeResumeOffer(): Promise<DownloadList> {
    const entries: ReadonlyArray<DownloadEntry> = this.resumeOffer;
    this.resumeOffer = [];
    return Promise.resolve({ entries });
  }

  public async getSettings(): Promise<DownloadSettings> {
    return Promise.resolve(this.settings);
  }

  public async updateSettings(update: DownloadSettingsUpdate): Promise<DownloadSettings> {
    return Promise.resolve(
      this.settingsChanged({
        ...this.settings,
        askWhereToSave: update.askWhereToSave ?? this.settings.askWhereToSave,
        openSafeFilesWhenDone: update.openSafeFilesWhenDone ?? this.settings.openSafeFilesWhenDone,
      }),
    );
  }

  public async chooseFolder(): Promise<DownloadSettings> {
    return Promise.resolve(
      this.settingsChanged({ ...this.settings, folder: `/Users/preview/Folder ${String(this.nextFolder++)}` }),
    );
  }

  public onEntryChanged(listener: DownloadEntryListener): Unsubscribe {
    return this.listen(this.entryListeners, listener);
  }

  public onListChanged(listener: DownloadListListener): Unsubscribe {
    return this.listen(this.listListeners, listener);
  }

  public onDangerDetected(listener: DownloadEntryListener): Unsubscribe {
    return this.listen(this.dangerListeners, listener);
  }

  public onSettingsChanged(listener: DownloadSettingsListener): Unsubscribe {
    return this.listen(this.settingsListeners, listener);
  }

  private apply(entry: DownloadEntry, command: DownloadCommand): void {
    switch (command) {
      case DownloadCommand.Pause:
        this.change({ ...entry, state: DownloadState.Paused, canResume: true, bytesPerSecond: 0 });
        break;
      case DownloadCommand.Resume:
      case DownloadCommand.Retry:
      case DownloadCommand.Keep:
        this.change({ ...entry, state: DownloadState.Progressing, canResume: false });
        break;
      case DownloadCommand.Cancel:
        this.change({ ...entry, state: DownloadState.Cancelled, canResume: false, bytesPerSecond: 0 });
        break;
      case DownloadCommand.Remove:
      case DownloadCommand.Discard:
        this.entries = this.entries.filter((existing: DownloadEntry): boolean => existing.id !== entry.id);
        this.listChanged();
        break;
      case DownloadCommand.Open:
      case DownloadCommand.Reveal:
        break;
    }
  }

  private current(): DownloadList {
    return { entries: [...this.entries] };
  }

  private listChanged(): DownloadList {
    const list: DownloadList = this.current();
    for (const listener of this.listListeners) {
      listener(list);
    }
    return list;
  }

  private settingsChanged(settings: DownloadSettings): DownloadSettings {
    this.settings = settings;
    for (const listener of this.settingsListeners) {
      listener(settings);
    }
    return settings;
  }

  private listen<TListener>(listeners: Set<TListener>, listener: TListener): Unsubscribe {
    listeners.add(listener);
    return (): void => {
      listeners.delete(listener);
    };
  }
}
