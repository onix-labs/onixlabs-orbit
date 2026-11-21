import { basename, dirname, join } from 'node:path';

import { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadCommandRequest } from '@shared/downloads/download-command-request';
import { downloadCommandsFor } from '@shared/downloads/download-commands-for';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadList } from '@shared/downloads/download-list';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import { DownloadState } from '@shared/downloads/download-state';
import { isActiveDownload } from '@shared/downloads/is-active-download';
import { isDangerousDownload } from '@shared/downloads/is-dangerous-download';
import { isFinishedDownload } from '@shared/downloads/is-finished-download';
import { isPassiveDownload } from '@shared/downloads/is-passive-download';

import { WebSessionKind } from '../web/web-session-kind';
import type { AttachedDownloadSession } from './attached-download-session';
import { DownloadCommandError } from './download-command-error';
import type { DownloadHandle } from './download-handle';
import type { DownloadManagerServices } from './download-manager-services';
import { DownloadNotFoundError } from './download-not-found-error';
import { DownloadOutcome } from './download-outcome';
import { DownloadUpdate } from './download-update';
import { keepPrompt } from './keep-prompt';
import { openPrompt } from './open-prompt';
import type { StoredDownload } from './stored-download';
import { TrackedDownload } from './tracked-download';
import { uniqueFileName } from './unique-file-name';

/** Progress goes to the windows at most four times a second per download. */
const publishInterval: number = 250;
/** Progress reaches the history every two seconds, so a crash loses little. */
const persistInterval: number = 2000;

/**
 * Every download from every web session: where each is saved, how it is going, and what the user
 * can do with it. Keeps the history (except private windows'), carries on downloads an earlier run
 * left unfinished, and holds dangerous files until the user keeps them.
 *
 * macOS quarantine needs nothing here: Chromium marks every downloaded file with
 * `com.apple.quarantine` and its source address, so Gatekeeper checks it when it is first opened.
 */
export class DownloadManager {
  private readonly downloads: Map<string, TrackedDownload> = new Map<string, TrackedDownload>();
  private readonly sessions: Map<string, AttachedDownloadSession> = new Map<string, AttachedDownloadSession>();
  /** Downloads asked to carry on from an earlier run, by the path their session will report. */
  private readonly resuming: Map<string, TrackedDownload> = new Map<string, TrackedDownload>();
  /** Downloads asked to start again, by the address their session will report. */
  private readonly retrying: Map<string, TrackedDownload> = new Map<string, TrackedDownload>();
  /** Sessions that are gone; Electron gives no way to stop listening to them. */
  private readonly detached: WeakSet<AttachedDownloadSession> = new WeakSet<AttachedDownloadSession>();
  /** The names in the download folder, in lower case, so a new file never overwrites one. */
  private folderNames: ReadonlySet<string> = new Set<string>();
  private resumeOffer: ReadonlyArray<string> = [];
  private isStopping: boolean = false;

  public constructor(private readonly services: DownloadManagerServices) {
    services.settings.onChanged((): void => {
      void this.refreshFolderNames();
    });
  }

  /**
   * Loads the history. Downloads that were still running when Orbit last stopped are marked
   * interrupted, and offered to carry on when their partial file is still there.
   */
  public async restore(): Promise<void> {
    const records: ReadonlyArray<StoredDownload> = await this.services.store.list();
    const offer: Array<string> = [];
    for (const record of records) {
      const tracked: TrackedDownload = TrackedDownload.fromStored(record);
      if (isActiveDownload(tracked.toEntry()) || tracked.state === DownloadState.Interrupted) {
        await this.markStoppedByQuit(tracked, record.partialPath);
        if (tracked.resumable) {
          offer.push(tracked.id);
        }
      }
      this.downloads.set(tracked.id, tracked);
    }
    this.resumeOffer = offer;
    await this.refreshFolderNames();
  }

  /**
   * Starts handling a web session's downloads.
   * @param attached The session.
   */
  public attach(attached: AttachedDownloadSession): void {
    if (!this.sessions.has(attached.label)) {
      this.sessions.set(attached.label, attached);
    }
    attached.session.onWillDownload((handle: DownloadHandle, pageUrl: string | undefined): void => {
      if (!this.detached.has(attached)) {
        this.track(attached, handle, pageUrl);
      }
    });
  }

  /**
   * Stops handling a session that is gone. A private window's downloads go with it, running ones
   * cancelled, as its history was only ever in memory; other sessions' history stays (a removed
   * docked app's files are still the user's).
   * @param attached The session, as it was attached.
   */
  public detach(attached: AttachedDownloadSession): void {
    this.detached.add(attached);
    if (this.sessions.get(attached.label) === attached) {
      this.sessions.delete(attached.label);
    }
    const gone: Array<string> = [];
    for (const tracked of this.downloads.values()) {
      if (tracked.source === attached && tracked.isPrivate) {
        const handle: DownloadHandle | undefined = tracked.handle;
        tracked.handle = undefined;
        handle?.cancel();
        gone.push(tracked.id);
      }
    }
    this.forget(gone);
  }

  public list(): DownloadList {
    const entries: Array<DownloadEntry> = [...this.downloads.values()].map((tracked: TrackedDownload): DownloadEntry =>
      tracked.toEntry(),
    );
    entries.sort((left: DownloadEntry, right: DownloadEntry): number => right.startedAt - left.startedAt);
    return { entries };
  }

  /**
   * Does what the user asked to one download.
   * @param request The download and the command.
   * @returns Returns the list as it now stands.
   */
  public async run(request: DownloadCommandRequest): Promise<DownloadList> {
    const tracked: TrackedDownload = this.find(request.id);
    if (!downloadCommandsFor(tracked.toEntry()).includes(request.command)) {
      throw new DownloadCommandError(`Can't ${request.command} a download that is ${tracked.state}.`);
    }
    switch (request.command) {
      case DownloadCommand.Pause:
        tracked.handle?.pause();
        this.changeState(tracked, DownloadState.Paused);
        break;
      case DownloadCommand.Resume:
        await this.resume(tracked);
        break;
      case DownloadCommand.Cancel:
        await this.cancel(tracked);
        break;
      case DownloadCommand.Retry:
        await this.retry(tracked);
        break;
      case DownloadCommand.Open:
        if (tracked.isDangerous && !(await this.services.confirmer.confirm(openPrompt(tracked.fileName)))) {
          break;
        }
        await this.services.files.open(tracked.savePath);
        break;
      case DownloadCommand.Reveal:
        this.services.files.reveal(tracked.savePath);
        break;
      case DownloadCommand.Keep:
        if (!(await this.services.confirmer.confirm(keepPrompt(tracked.fileName)))) {
          break;
        }
        tracked.handle?.resume();
        this.changeState(tracked, DownloadState.Progressing);
        break;
      case DownloadCommand.Remove:
      case DownloadCommand.Discard:
        await this.drop(tracked);
        break;
    }
    return this.list();
  }

  /**
   * Removes every finished download from the list. The files stay where they are.
   * @returns Returns the list as it now stands.
   */
  public clearFinished(): DownloadList {
    const finished: ReadonlyArray<string> = [...this.downloads.values()]
      .filter((tracked: TrackedDownload): boolean => isFinishedDownload(tracked.toEntry()))
      .map((tracked: TrackedDownload): string => tracked.id);
    this.forget(finished);
    return this.list();
  }

  /**
   * The downloads the last run left unfinished that can still carry on, once per run.
   * @returns Returns them the first time, and an empty list after.
   */
  public takeResumeOffer(): DownloadList {
    const entries: Array<DownloadEntry> = [];
    for (const id of this.resumeOffer) {
      const tracked: TrackedDownload | undefined = this.downloads.get(id);
      if (tracked?.state === DownloadState.Interrupted && tracked.resumable) {
        entries.push(tracked.toEntry());
      }
    }
    this.resumeOffer = [];
    return { entries };
  }

  /**
   * Writes every running download's progress, and stops listening: while Orbit quits, Chromium ends
   * running downloads, and recording that as "cancelled" would lose the chance to carry them on.
   */
  public async stop(): Promise<void> {
    this.isStopping = true;
    const running: ReadonlyArray<TrackedDownload> = [...this.downloads.values()].filter(
      (tracked: TrackedDownload): boolean => tracked.handle !== undefined && !tracked.isPrivate,
    );
    await Promise.all(
      running.map(async (tracked: TrackedDownload): Promise<void> => {
        await this.keepPartial(tracked);
        await this.services.store.save(tracked.toStored());
      }),
    );
  }

  // Chromium deletes the file a download is writing when it shuts down, so a second name for it
  // (a hard link beside it) keeps what has arrived, for carrying on next time.
  private async keepPartial(tracked: TrackedDownload): Promise<void> {
    const handle: DownloadHandle | undefined = tracked.handle;
    if (handle === undefined) {
      return;
    }
    this.read(tracked, handle);
    if (tracked.savePath === '' || tracked.state === DownloadState.AwaitingConfirmation) {
      return;
    }
    const keptPath: string = join(dirname(tracked.savePath), `.${basename(tracked.savePath)}.orbit-partial`);
    if (await this.services.files.keep(tracked.savePath, keptPath)) {
      tracked.partialPath = keptPath;
    }
  }

  // A partial file kept from an earlier run that will not be carried on.
  private async discardPartial(tracked: TrackedDownload): Promise<void> {
    const kept: string = tracked.partialPath;
    if (kept === '') {
      return;
    }
    tracked.partialPath = '';
    try {
      await this.services.files.remove(kept);
    } catch (error: unknown) {
      this.services.logger.warn('downloads', 'Could not delete a partial download.', error);
    }
  }

  private track(attached: AttachedDownloadSession, handle: DownloadHandle, pageUrl: string | undefined): void {
    if (this.isStopping) {
      return;
    }
    const resumed: TrackedDownload | undefined = this.resuming.get(handle.savePath());
    if (resumed !== undefined) {
      this.resuming.delete(handle.savePath());
      this.bind(resumed, handle);
      resumed.rate.reset();
      handle.resume();
      this.changeState(resumed, DownloadState.Progressing);
      return;
    }
    const originalUrl: string = handle.urlChain()[0] ?? handle.url();
    const retried: TrackedDownload | undefined = this.retrying.get(originalUrl);
    this.retrying.delete(originalUrl);
    // A retry may take its own earlier name back: that file was the cancelled try's, and the
    // folder's listing may not know it has gone yet.
    const freed: string | undefined = retried === undefined || retried.savePath === '' ? undefined : retried.savePath;
    const tracked: TrackedDownload = retried ?? new TrackedDownload(this.services.ids());
    tracked.url = handle.url();
    tracked.urlChain = handle.urlChain();
    tracked.pageUrl = pageUrl ?? retried?.pageUrl;
    tracked.fileName = handle.fileName();
    tracked.mimeType = handle.mimeType();
    tracked.totalBytes = handle.totalBytes();
    tracked.receivedBytes = 0;
    tracked.eTag = '';
    tracked.lastModified = '';
    tracked.state = DownloadState.Progressing;
    tracked.startedAt = this.services.clock.now();
    tracked.finishedAt = undefined;
    tracked.resumable = false;
    tracked.isPrivate = attached.kind === WebSessionKind.Private;
    tracked.sessionLabel = attached.label;
    tracked.source = attached;
    tracked.isDangerous = isDangerousDownload(tracked.fileName, tracked.mimeType, tracked.url);
    tracked.rate.reset();
    this.chooseSavePath(tracked, handle, freed);
    this.bind(tracked, handle);
    this.downloads.set(tracked.id, tracked);
    if (tracked.isDangerous) {
      // Held before any of it is kept; the user decides in the window.
      handle.pause();
      tracked.state = DownloadState.AwaitingConfirmation;
    }
    this.publish(tracked);
    this.persist(tracked);
    if (tracked.isDangerous) {
      this.warn(tracked);
    }
  }

  private chooseSavePath(tracked: TrackedDownload, handle: DownloadHandle, freed: string | undefined): void {
    const settings: DownloadSettings = this.services.settings.settings;
    const folder: string = dirname(join(settings.folder, 'file'));
    const taken: Set<string> = new Set<string>(this.folderNames);
    if (freed !== undefined && dirname(freed) === folder) {
      taken.delete(basename(freed).toLowerCase());
    }
    for (const other of this.downloads.values()) {
      if (other !== tracked && other.savePath !== '' && dirname(other.savePath) === folder) {
        taken.add(basename(other.savePath).toLowerCase());
      }
    }
    const name: string = uniqueFileName(tracked.fileName, taken);
    const path: string = join(folder, name);
    if (settings.askWhereToSave) {
      handle.askForSavePath(path);
      tracked.savePath = '';
    } else {
      handle.setSavePath(path);
      tracked.savePath = path;
    }
    tracked.fileName = name;
  }

  private bind(tracked: TrackedDownload, handle: DownloadHandle): void {
    tracked.handle = handle;
    // A handle that was replaced (by a retry) or let go (by a removal) is no longer listened to.
    handle.onUpdated((update: DownloadUpdate): void => {
      if (tracked.handle === handle && !this.isStopping) {
        this.updated(tracked, handle, update);
      }
    });
    handle.onDone((outcome: DownloadOutcome): void => {
      if (tracked.handle === handle && !this.isStopping) {
        this.done(tracked, handle, outcome);
      }
    });
  }

  private updated(tracked: TrackedDownload, handle: DownloadHandle, update: DownloadUpdate): void {
    const previous: DownloadState = tracked.state;
    this.read(tracked, handle);
    const now: number = this.services.clock.now();
    tracked.rate.record(tracked.receivedBytes, now);
    if (update === DownloadUpdate.Interrupted) {
      tracked.state = DownloadState.Interrupted;
      tracked.resumable = handle.canResume();
    } else if (tracked.state !== DownloadState.AwaitingConfirmation) {
      tracked.state = handle.isPaused() ? DownloadState.Paused : DownloadState.Progressing;
    }
    const changed: boolean = previous !== tracked.state;
    if (changed || now - tracked.lastPublishedAt >= publishInterval) {
      this.publish(tracked);
    }
    if (changed || now - tracked.lastPersistedAt >= persistInterval) {
      this.persist(tracked);
    }
  }

  private done(tracked: TrackedDownload, handle: DownloadHandle, outcome: DownloadOutcome): void {
    this.read(tracked, handle);
    tracked.handle = undefined;
    tracked.rate.reset();
    tracked.resumable = false;
    tracked.finishedAt = this.services.clock.now();
    switch (outcome) {
      case DownloadOutcome.Completed:
        tracked.state = DownloadState.Completed;
        this.finished(tracked);
        break;
      case DownloadOutcome.Cancelled:
        if (tracked.savePath === '') {
          // The user closed the save dialog: they never wanted it.
          this.forget([tracked.id]);
          return;
        }
        tracked.state = DownloadState.Cancelled;
        break;
      case DownloadOutcome.Interrupted:
        tracked.state = DownloadState.Interrupted;
        break;
    }
    this.publish(tracked);
    this.persist(tracked);
    void this.refreshFolderNames();
  }

  private read(tracked: TrackedDownload, handle: DownloadHandle): void {
    tracked.url = handle.url();
    tracked.urlChain = handle.urlChain();
    tracked.receivedBytes = handle.receivedBytes();
    const total: number = handle.totalBytes();
    if (total > 0) {
      tracked.totalBytes = total;
    }
    const path: string = handle.savePath();
    if (path !== '') {
      tracked.savePath = path;
      tracked.fileName = basename(path);
    }
    tracked.eTag = handle.eTag();
    tracked.lastModified = handle.lastModified();
  }

  private finished(tracked: TrackedDownload): void {
    if (this.services.focus.focusedWindowId() === undefined) {
      this.services.notifier.notify('Download finished', tracked.fileName);
    }
    // Only documents, pictures and media open by themselves: anything that can run code, install
    // something or open other files waits for the user to open it.
    if (
      this.services.settings.settings.openSafeFilesWhenDone &&
      !tracked.isDangerous &&
      isPassiveDownload(tracked.fileName)
    ) {
      this.services.files.open(tracked.savePath).catch((error: unknown): void => {
        this.services.logger.warn('downloads', 'Could not open a finished download.', error);
      });
    }
  }

  private warn(tracked: TrackedDownload): void {
    const windowId: number | undefined = this.services.focus.focusedWindowId();
    if (windowId === undefined) {
      this.services.notifier.notify(
        'Keep this download?',
        `${tracked.fileName} could harm your computer. Open Orbit's downloads to keep or discard it.`,
      );
    } else {
      this.services.reporter.dangerDetected(tracked.toEntry(), windowId);
    }
  }

  private async resume(tracked: TrackedDownload): Promise<void> {
    tracked.rate.reset();
    if (tracked.handle !== undefined) {
      tracked.handle.resume();
      this.changeState(tracked, DownloadState.Progressing);
      return;
    }
    // From an earlier run: the session rebuilds the download from its partial file, which goes
    // back where the download writes first.
    const attached: AttachedDownloadSession = this.sessionFor(tracked);
    if (tracked.partialPath !== '') {
      await this.services.files.move(tracked.partialPath, tracked.savePath);
      tracked.partialPath = '';
    }
    this.resumeOffer = this.resumeOffer.filter((id: string): boolean => id !== tracked.id);
    this.resuming.set(tracked.savePath, tracked);
    attached.session.resumeInterrupted({
      path: tracked.savePath,
      urlChain: tracked.urlChain,
      mimeType: tracked.mimeType,
      offset: tracked.receivedBytes,
      length: tracked.totalBytes,
      lastModified: tracked.lastModified,
      eTag: tracked.eTag,
      startedAt: tracked.startedAt,
    });
    if (tracked.state === DownloadState.Interrupted) {
      this.changeState(tracked, DownloadState.Progressing);
    }
  }

  private async cancel(tracked: TrackedDownload): Promise<void> {
    if (tracked.handle === undefined) {
      await this.discardPartial(tracked);
      tracked.finishedAt = this.services.clock.now();
      this.changeState(tracked, DownloadState.Cancelled);
      return;
    }
    // The handle reports the cancellation, which records it.
    tracked.handle.cancel();
  }

  private async retry(tracked: TrackedDownload): Promise<void> {
    const attached: AttachedDownloadSession = this.sessionFor(tracked);
    await this.discardPartial(tracked);
    this.retrying.set(tracked.originalUrl, tracked);
    attached.session.download(tracked.originalUrl);
  }

  private async drop(tracked: TrackedDownload): Promise<void> {
    const handle: DownloadHandle | undefined = tracked.handle;
    tracked.handle = undefined;
    handle?.cancel();
    this.forget([tracked.id]);
    await this.discardPartial(tracked);
  }

  private forget(ids: ReadonlyArray<string>): void {
    if (ids.length === 0) {
      return;
    }
    for (const id of ids) {
      this.downloads.delete(id);
    }
    this.resumeOffer = this.resumeOffer.filter((id: string): boolean => !ids.includes(id));
    this.services.store.remove(ids).catch((error: unknown): void => {
      this.services.logger.error('downloads', 'Could not remove downloads from the history.', error);
    });
    this.services.reporter.listChanged(this.list());
  }

  private async markStoppedByQuit(tracked: TrackedDownload, partialPath: string): Promise<void> {
    tracked.finishedAt = undefined;
    if (tracked.state === DownloadState.AwaitingConfirmation) {
      // The user never agreed to keep it.
      tracked.state = DownloadState.Cancelled;
      tracked.finishedAt = this.services.clock.now();
    } else {
      const size: number | undefined = await this.services.files.size(partialPath);
      tracked.state = DownloadState.Interrupted;
      tracked.resumable = size !== undefined && size > 0 && tracked.urlChain.length > 0;
      // Chromium truncates the partial file to the offset it is given, so a smaller recorded size
      // is safe; a larger one is not.
      tracked.receivedBytes = Math.min(tracked.receivedBytes, size ?? 0);
    }
    await this.services.store.save(tracked.toStored());
  }

  private sessionFor(tracked: TrackedDownload): AttachedDownloadSession {
    const attached: AttachedDownloadSession | undefined =
      this.sessions.get(tracked.sessionLabel) ??
      [...this.sessions.values()].find(
        (candidate: AttachedDownloadSession): boolean => candidate.kind === WebSessionKind.Browser,
      );
    if (attached === undefined) {
      throw new DownloadCommandError('The web session this download came from is not open.');
    }
    return attached;
  }

  private find(id: string): TrackedDownload {
    const tracked: TrackedDownload | undefined = this.downloads.get(id);
    if (tracked === undefined) {
      throw new DownloadNotFoundError(id);
    }
    return tracked;
  }

  private changeState(tracked: TrackedDownload, state: DownloadState): void {
    tracked.state = state;
    this.publish(tracked);
    this.persist(tracked);
  }

  private publish(tracked: TrackedDownload): void {
    tracked.lastPublishedAt = this.services.clock.now();
    this.services.reporter.changed(tracked.toEntry());
  }

  private persist(tracked: TrackedDownload): void {
    if (tracked.isPrivate) {
      return;
    }
    tracked.lastPersistedAt = this.services.clock.now();
    this.services.store.save(tracked.toStored()).catch((error: unknown): void => {
      this.services.logger.error('downloads', 'Could not save a download to the history.', error);
    });
  }

  private async refreshFolderNames(): Promise<void> {
    try {
      const names: ReadonlyArray<string> = await this.services.files.names(this.services.settings.settings.folder);
      this.folderNames = new Set<string>(names.map((name: string): string => name.toLowerCase()));
    } catch (error: unknown) {
      this.services.logger.warn('downloads', 'Could not read the download folder.', error);
    }
  }
}
