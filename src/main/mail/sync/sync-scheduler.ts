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
  /** When the next sync is due, for {@link setPace}. */
  private nextAt: number | undefined = undefined;
  /** The soonest something asked to be looked at, for {@link wakeIn}. */
  private wakeAt: number | undefined = undefined;

  /**
   * @param timer Schedules the next run.
   * @param task The sync.
   * @param intervalMilliseconds The usual time between syncs.
   * @param random A number in [0, 1), for the jitter.
   * @param logger Where a failed sync is noted.
   * @param now The time, for knowing when the next sync is due.
   */
  public constructor(
    private readonly timer: SyncTimer,
    private readonly task: () => Promise<void>,
    private intervalMilliseconds: number,
    private readonly random: () => number,
    private readonly logger: AppLogger,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * Changes the usual time between syncs. A shorter one brings the next sync forward when it is
   * further off than the new time; a longer one waits for the sync already planned.
   * @param milliseconds The new time between syncs.
   */
  public setPace(milliseconds: number): void {
    this.intervalMilliseconds = milliseconds;
    const due: number | undefined = this.nextAt;
    if (!this.stopped && this.running === undefined && due !== undefined && due - this.now() > milliseconds) {
      this.schedule(this.jittered());
    }
  }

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

  /**
   * Makes sure a sync runs by a time, as when a message held for Undo is due.
   * @param milliseconds How long from now.
   */
  public wakeIn(milliseconds: number): void {
    const at: number = this.now() + Math.max(0, milliseconds);
    this.wakeAt = this.wakeAt === undefined ? at : Math.min(this.wakeAt, at);
    if (!this.stopped && this.running === undefined && (this.nextAt === undefined || this.nextAt > at)) {
      this.schedule(Math.max(0, milliseconds));
    }
  }

  /**
   * Brings the next sync forward to about a second from now. Asked while a sync runs, another
   * follows it: the running one may already have looked where the news is.
   */
  public requestSoon(): void {
    if (this.running !== undefined) {
      this.wakeIn(1000);
    } else if (!this.stopped) {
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
      // What was asked for by now is seen to by this sync; what is asked for from here needs another.
      if (this.wakeAt !== undefined && this.wakeAt <= this.now()) {
        this.wakeAt = undefined;
      }
      try {
        await this.task();
      } catch (error: unknown) {
        this.logger.error('mail', 'The mail sync failed.', error);
      }
    } while (this.wasAskedAgain());
    if (!this.stopped) {
      const wake: number | undefined = this.wakeAt === undefined ? undefined : this.wakeAt - this.now();
      this.wakeAt = undefined;
      this.schedule(wake === undefined ? this.jittered() : Math.min(Math.max(0, wake), this.jittered()));
    }
  }

  private jittered(): number {
    return Math.round(this.intervalMilliseconds * (0.8 + this.random() * 0.4));
  }

  // A method, not the field, because the field changes while the task is awaited.
  private wasAskedAgain(): boolean {
    return this.again;
  }

  private schedule(milliseconds: number): void {
    this.cancel?.();
    this.nextAt = this.now() + milliseconds;
    this.cancel = this.timer.after(milliseconds, (): void => {
      void this.runNow();
    });
  }
}
