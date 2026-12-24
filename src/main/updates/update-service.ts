import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { UpdateStage } from '@shared/updates/update-stage';
import type { UpdateStatus } from '@shared/updates/update-status';
import type { UpdateStatusListener } from '@shared/updates/update-status-listener';

import type { AppLogger } from '../logging/app-logger';
import type { AppUpdater } from './app-updater';
import { isNewerVersion } from './is-newer-version';
import type { UpdateAlerts } from './update-alerts';
import { UpdateRefusedError } from './update-refused-error';
import type { UpdateRelease } from './update-release';
import type { UpdateSource } from './update-source';
import { UpdateSupport } from './update-support';
import type { UpdateSupportCheck } from './update-support-check';

/** How long after one look for an update the next is due. */
const checkEvery: number = 6 * 60 * 60 * 1000;
/** How often a version is downloaded without being asked for, when each download fails (it is about 200 MB). */
const mostTries: number = 3;

const unsupported: ReadonlyMap<UpdateSupport, string> = new Map<UpdateSupport, string>([
  [UpdateSupport.NotARelease, 'This copy of Orbit isn’t an ONIXLabs release, so it can’t update itself.'],
  [
    UpdateSupport.TestVersion,
    'This is a test version of Orbit, so it can’t update itself. Download the finished one to replace it.',
  ],
  [
    UpdateSupport.ReadOnly,
    'Orbit can’t update itself from where it is. Quit it, move it to your Applications folder, and open it from there.',
  ],
]);

/**
 * Keeps Orbit up to date: looks for a newer version, downloads it in the background, and leaves it
 * to go in when Orbit next closes. It never restarts Orbit unless asked.
 */
export class UpdateService {
  private current: UpdateStatus = { stage: UpdateStage.Idle };
  private checking: Promise<UpdateStatus> | undefined = undefined;
  private lastTriedAt: number | undefined = undefined;
  /** Whether the user asked for the look going on now, even if it began by itself. */
  private isAsked: boolean = false;
  /** The version that last failed to go in, and how often: after a few it waits to be asked for. */
  private failed: { readonly version: string; readonly tries: number } | undefined = undefined;
  /** The version the user was last told is out, so they are told once. */
  private announced: string | undefined = undefined;
  private readonly listeners: Set<UpdateStatusListener> = new Set<UpdateStatusListener>();

  /**
   * @param version This Orbit's version.
   * @param support Whether this copy can update itself.
   * @param source Where the newest version is published.
   * @param updater Downloads an update and puts it in.
   * @param alerts Tells the user one is ready.
   * @param restartIntoUpdate Quits Orbit so that the update goes in and opens.
   * @param logger The log.
   * @param now The time.
   */
  public constructor(
    private readonly version: string,
    private readonly support: UpdateSupportCheck,
    private readonly source: UpdateSource,
    private readonly updater: AppUpdater,
    private readonly alerts: UpdateAlerts,
    private readonly restartIntoUpdate: () => void,
    private readonly logger: AppLogger,
    private readonly now: () => Date,
  ) {}

  public get status(): UpdateStatus {
    return this.current;
  }

  /** Looks for an update if none has been looked for in a while. */
  public async checkIfDue(): Promise<void> {
    if (this.lastTriedAt === undefined || this.now().getTime() - this.lastTriedAt >= checkEvery) {
      await this.check(false);
    }
  }

  /**
   * Looks for an update, and starts downloading one it finds.
   * @param isAsked Whether the user asked, which tries again what failed before, and needs no notice.
   * @returns Returns how things stand once that is known, without waiting for the download.
   */
  public async check(isAsked: boolean): Promise<UpdateStatus> {
    if (this.current.stage === UpdateStage.Downloading || this.current.stage === UpdateStage.Ready) {
      return this.current;
    }
    this.isAsked ||= isAsked;
    this.checking ??= this.look().finally((): void => {
      this.checking = undefined;
      this.isAsked = false;
    });
    return this.checking;
  }

  /**
   * Restarts into the downloaded update.
   * @returns Returns `false` when none is ready.
   */
  public restart(): boolean {
    if (this.current.stage !== UpdateStage.Ready) {
      return false;
    }
    this.restartIntoUpdate();
    return true;
  }

  public onChanged(listener: UpdateStatusListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private async look(): Promise<UpdateStatus> {
    const before: UpdateStatus = this.current;
    this.lastTriedAt = this.now().getTime();
    this.set({ stage: UpdateStage.Checking, checkedAt: before.checkedAt });
    try {
      const support: UpdateSupport = await this.support.check();
      const problem: string | undefined = unsupported.get(support);
      if (problem !== undefined) {
        return this.set({ stage: UpdateStage.Unavailable, problem });
      }
      const release: UpdateRelease | undefined = await this.source.newest();
      const checkedAt: string = this.now().toISOString();
      if (release === undefined || !isNewerVersion(release.version, this.version)) {
        return this.set({ stage: UpdateStage.UpToDate, checkedAt });
      }
      const version: string = release.version;
      // Read only now, as the user may have asked meanwhile.
      const isAsked: boolean = this.isAsked;
      if (!isAsked && support === UpdateSupport.NeedsPassword) {
        if (this.announced !== version) {
          this.announced = version;
          this.alerts.available(version);
        }
        return this.set({ stage: UpdateStage.Available, version, checkedAt });
      }
      if (!isAsked && this.failed?.version === version && this.failed.tries >= mostTries) {
        return this.set(this.failedDownload(version, checkedAt));
      }
      const status: UpdateStatus = this.set({ stage: UpdateStage.Downloading, version, checkedAt });
      void this.download(release, checkedAt, isAsked);
      return status;
    } catch (error: unknown) {
      this.logger.warn('updates', 'Could not look for a newer Orbit.', error);
      return this.set({
        stage: UpdateStage.Failed,
        problem: 'Orbit couldn’t find out whether there is a newer version. Check that you’re online, then try again.',
        checkedAt: before.checkedAt,
      });
    }
  }

  private async download(release: UpdateRelease, checkedAt: string, isAsked: boolean): Promise<void> {
    const version: string = release.version;
    this.logger.info('updates', `Downloading Orbit ${version}.`);
    try {
      await this.updater.download(release.feedUrl);
    } catch (error: unknown) {
      this.logger.warn('updates', `Could not download Orbit ${version}.`, error);
      const before: number = this.failed?.version === version ? this.failed.tries : 0;
      this.failed = { version, tries: error instanceof UpdateRefusedError ? mostTries : before + 1 };
      this.set(this.failedDownload(version, checkedAt));
      return;
    }
    this.logger.info('updates', `Orbit ${version} is ready to go in.`);
    this.set({ stage: UpdateStage.Ready, version, checkedAt });
    if (!isAsked) {
      this.alerts.ready(version);
    }
  }

  private failedDownload(version: string, checkedAt: string): UpdateStatus {
    return {
      stage: UpdateStage.Failed,
      version,
      problem: `Orbit ${version} is out, but it couldn’t be downloaded and checked. This Orbit hasn’t changed.`,
      checkedAt,
    };
  }

  private set(status: UpdateStatus): UpdateStatus {
    this.current = status;
    for (const listener of this.listeners) {
      listener(status);
    }
    return status;
  }
}
