import type { AppLogger } from '../../logging/app-logger';
import type { SyncTimer } from './sync-timer';

/**
 * Runs the mail sync in the background on a timer, with jitter so several Orbits (or several
 * accounts' servers) are not hit at the same moment. Never runs two syncs at once: a request while
 * one runs makes it go round once more. Asynchronous throughout, so the main process never waits.
 */
export class SyncScheduler {
  private cancel: (() => void) | undefined = undefined;
  private running: Promise<void> | undefined = undefined;
  private again: boolean = false;
  private stopped: boolean = true;

  /**
   * @param timer Schedules the next run.
   * @param task The sync.
   * @param intervalMilliseconds The usual time between syncs.
   * @param random A number in [0, 1), for the jitter.
   * @param logger Where a failed sync is noted.
   */
  public constructor(
    private readonly timer: SyncTimer,
    private readonly task: () => Promise<void>,
    private readonly intervalMilliseconds: number,
    private readonly random: () => number,
    private readonly logger: AppLogger,
  ) {}

  public start(firstDelayMilliseconds: number): void {
    this.stopped = false;
    this.schedule(firstDelayMilliseconds);
  }

  /** Stops syncing, once the sync that is running (if one is) has finished. */
  public async stop(): Promise<void> {
    this.stopped = true;
    this.again = false;
    this.cancel?.();
    this.cancel = undefined;
    await this.running;
  }

  /** Brings the next sync forward to about a second from now. */
  public requestSoon(): void {
    if (!this.stopped) {
      this.schedule(1000);
    }
  }

  /**
   * Syncs now, or waits for the sync that is running (and runs once more after it).
   */
  public async runNow(): Promise<void> {
    if (this.running !== undefined) {
      this.again = true;
      await this.running;
      return;
    }
    this.running = this.execute();
    try {
      await this.running;
    } finally {
      this.running = undefined;
    }
  }

  private async execute(): Promise<void> {
    this.cancel?.();
    do {
      this.again = false;
      try {
        await this.task();
      } catch (error: unknown) {
        this.logger.error('mail', 'The mail sync failed.', error);
      }
    } while (this.wasAskedAgain());
    if (!this.stopped) {
      this.schedule(Math.round(this.intervalMilliseconds * (0.8 + this.random() * 0.4)));
    }
  }

  // A method, not the field, because the field changes while the task is awaited.
  private wasAskedAgain(): boolean {
    return this.again;
  }

  private schedule(milliseconds: number): void {
    this.cancel?.();
    this.cancel = this.timer.after(milliseconds, (): void => {
      void this.runNow();
    });
  }
}
