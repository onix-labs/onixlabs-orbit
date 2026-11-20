import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadList } from '@shared/downloads/download-list';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { DownloadSettingsUpdate } from '@shared/downloads/download-settings-update';
import { DownloadState } from '@shared/downloads/download-state';
import { isActiveDownload } from '@shared/downloads/is-active-download';
import type { DownloadsApi } from '@shared/ipc/downloads-api';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

/**
 * The downloads as the main process reports them, for the shell's downloads button and the
 * downloads page. The main process owns the downloads; this store mirrors them, forwards what the
 * user asks for, and asks the user about dangerous files and downloads left unfinished last time.
 */
@Injectable({ providedIn: 'root' })
export class DownloadsStore {
  private readonly current: WritableSignal<ReadonlyArray<DownloadEntry>> = signal<ReadonlyArray<DownloadEntry>>([]);
  private readonly currentSettings: WritableSignal<DownloadSettings | undefined> = signal<DownloadSettings | undefined>(
    undefined,
  );
  private isStarted: boolean = false;

  public readonly entries: Signal<ReadonlyArray<DownloadEntry>> = this.current.asReadonly();
  public readonly settings: Signal<DownloadSettings | undefined> = this.currentSettings.asReadonly();
  public readonly active: Signal<ReadonlyArray<DownloadEntry>> = computed<ReadonlyArray<DownloadEntry>>(
    (): ReadonlyArray<DownloadEntry> => this.current().filter(isActiveDownload),
  );
  /** How far the running downloads have got together, from 0 to 1, when their sizes are known. */
  public readonly progress: Signal<number | undefined> = computed<number | undefined>((): number | undefined => {
    const running: ReadonlyArray<DownloadEntry> = this.active().filter(
      (entry: DownloadEntry): boolean => entry.totalBytes > 0,
    );
    const total: number = running.reduce((sum: number, entry: DownloadEntry): number => sum + entry.totalBytes, 0);
    const received: number = running.reduce(
      (sum: number, entry: DownloadEntry): number => sum + entry.receivedBytes,
      0,
    );
    return total > 0 ? Math.min(1, received / total) : undefined;
  });

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
  ) {}

  /** Starts mirroring. Safe to call more than once. */
  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    const downloads: DownloadsApi = this.bridge.downloads;
    downloads.onEntryChanged((entry: DownloadEntry): void => {
      this.accept(entry);
    });
    downloads.onListChanged((list: DownloadList): void => {
      this.current.set(list.entries);
    });
    downloads.onSettingsChanged((settings: DownloadSettings): void => {
      this.currentSettings.set(settings);
    });
    downloads.onDangerDetected((entry: DownloadEntry): void => {
      void this.askToKeep(entry);
    });
    try {
      this.current.set((await downloads.list()).entries);
      this.currentSettings.set(await downloads.getSettings());
      this.offerToResume((await downloads.takeResumeOffer()).entries);
    } catch {
      this.toasts.show("Downloads couldn't be loaded.", Intent.Danger);
    }
  }

  public async run(entry: DownloadEntry, command: DownloadCommand): Promise<void> {
    try {
      this.current.set((await this.bridge.downloads.run({ id: entry.id, command })).entries);
    } catch {
      this.toasts.show(this.failureMessage(entry, command), Intent.Danger);
    }
  }

  public async clearFinished(): Promise<void> {
    this.current.set((await this.bridge.downloads.clearFinished()).entries);
  }

  public async updateSettings(update: DownloadSettingsUpdate): Promise<void> {
    this.currentSettings.set(await this.bridge.downloads.updateSettings(update));
  }

  public async chooseFolder(): Promise<void> {
    this.currentSettings.set(await this.bridge.downloads.chooseFolder());
  }

  private accept(entry: DownloadEntry): void {
    this.current.update((entries: ReadonlyArray<DownloadEntry>): ReadonlyArray<DownloadEntry> => {
      const others: Array<DownloadEntry> = entries.filter(
        (existing: DownloadEntry): boolean => existing.id !== entry.id,
      );
      return [...others, entry].sort(
        (left: DownloadEntry, right: DownloadEntry): number => right.startedAt - left.startedAt,
      );
    });
  }

  private async askToKeep(entry: DownloadEntry): Promise<void> {
    const keep: boolean = await this.confirm.ask({
      heading: 'Keep this file?',
      message: `“${entry.fileName}” is a type of file that can harm your computer. Only keep it if you trust ${this.sourceOf(entry)}.`,
      confirmLabel: 'Keep',
      cancelLabel: 'Discard',
      destructive: true,
    });
    const now: DownloadEntry | undefined = this.current().find(
      (candidate: DownloadEntry): boolean => candidate.id === entry.id,
    );
    // Another window may have answered while this one was asking.
    if (now?.state === DownloadState.AwaitingConfirmation) {
      await this.run(now, keep ? DownloadCommand.Keep : DownloadCommand.Discard);
    }
  }

  private offerToResume(entries: ReadonlyArray<DownloadEntry>): void {
    if (entries.length === 0) {
      return;
    }
    const message: string =
      entries.length === 1
        ? `“${entries[0]?.fileName ?? 'A download'}” didn't finish last time.`
        : `${String(entries.length)} downloads didn't finish last time.`;
    this.toasts.show(message, Intent.Info, {
      label: 'Resume',
      run: (): void => {
        void this.resumeAll(entries);
      },
    });
  }

  private async resumeAll(entries: ReadonlyArray<DownloadEntry>): Promise<void> {
    for (const entry of entries) {
      await this.run(entry, DownloadCommand.Resume);
    }
  }

  private sourceOf(entry: DownloadEntry): string {
    try {
      return new URL(entry.url).host || 'where it came from';
    } catch {
      return 'where it came from';
    }
  }

  private failureMessage(entry: DownloadEntry, command: DownloadCommand): string {
    switch (command) {
      case DownloadCommand.Open:
      case DownloadCommand.Reveal:
        return `“${entry.fileName}” couldn't be found. It may have been moved or deleted.`;
      case DownloadCommand.Resume:
      case DownloadCommand.Retry:
        return `“${entry.fileName}” couldn't carry on.`;
      case DownloadCommand.Pause:
      case DownloadCommand.Cancel:
      case DownloadCommand.Remove:
      case DownloadCommand.Keep:
      case DownloadCommand.Discard:
        return "That didn't work. Try again.";
    }
  }
}
