import type { SyncScheduler } from './sync-scheduler';

/** While an Orbit window is in front: about every 45 seconds, so new mail shows within a minute. */
const activeIntervalMilliseconds: number = 45_000;
/** Otherwise, about every three minutes. */
const idleIntervalMilliseconds: number = 3 * 60_000;
/** Coming back to a window checks at once, but not again within this, however often focus moves. */
const shortestGapMilliseconds: number = 20_000;

/**
 * How often mail is checked, from what the user is doing: more often while an Orbit window is in
 * front, at once on coming back to one or on waking the computer, and slowly otherwise. Services
 * that ask Orbit to slow down still pause their account (the synchronizer does), whatever the pace.
 */
export class MailSyncPace {
  private lastCheck: number = Number.NEGATIVE_INFINITY;

  public constructor(
    private readonly scheduler: SyncScheduler,
    private readonly now: () => number,
  ) {}

  /** An Orbit window came to the front. */
  public windowFocused(): void {
    this.scheduler.setPace(activeIntervalMilliseconds);
    if (this.now() - this.lastCheck >= shortestGapMilliseconds) {
      this.checkNow();
    }
  }

  /** No Orbit window is in front any more. */
  public windowsBlurred(): void {
    this.scheduler.setPace(idleIntervalMilliseconds);
  }

  /** The computer woke, or the screen was unlocked. */
  public resumed(): void {
    this.checkNow();
  }

  private checkNow(): void {
    this.lastCheck = this.now();
    this.scheduler.requestSoon();
  }
}
