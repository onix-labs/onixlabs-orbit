import type { BackupService } from './backup-service';

/** How often the schedule looks whether a backup is due. */
const checkEvery: number = 10 * 60 * 1000;
/** How long after start the first look waits, so start-up isn't slowed. */
const firstCheckAfter: number = 60 * 1000;

/**
 * Looks every few minutes whether a backup is due (the service decides), and checks the whole
 * database once soon after start. The timers never keep Orbit from quitting.
 */
export class BackupScheduler {
  private timers: Array<ReturnType<typeof setTimeout>> = [];

  public constructor(private readonly service: BackupService) {}

  public start(): void {
    const first: ReturnType<typeof setTimeout> = setTimeout((): void => {
      void this.service.checkHealth().then(async (): Promise<void> => this.service.backUpIfDue());
    }, firstCheckAfter);
    const every: ReturnType<typeof setInterval> = setInterval((): void => {
      void this.service.backUpIfDue();
    }, checkEvery);
    first.unref();
    every.unref();
    this.timers = [first, every];
  }

  public stop(): void {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers = [];
  }
}
