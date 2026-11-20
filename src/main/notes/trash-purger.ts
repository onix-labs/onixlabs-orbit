import type { AppLogger } from '../logging/app-logger';
import type { NotesService } from './notes-service';

/** How often to look for notes that have been in the trash too long. */
const interval: number = 6 * 60 * 60 * 1000;

/**
 * Empties notes out of the trash once they have been there 30 days: when Orbit starts, and every
 * few hours while it runs, since Orbit often stays open for days.
 */
export class TrashPurger {
  private timer: ReturnType<typeof setInterval> | undefined = undefined;

  public constructor(
    private readonly service: NotesService,
    private readonly logger: AppLogger,
  ) {}

  public start(): void {
    void this.purge();
    this.timer = setInterval((): void => {
      void this.purge();
    }, interval);
    this.timer.unref();
  }

  public stop(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  private async purge(): Promise<void> {
    try {
      const removed: number = await this.service.purgeExpired();
      if (removed > 0) {
        this.logger.info('notes', `Deleted ${String(removed)} notes that were in the trash for 30 days.`);
      }
    } catch (error: unknown) {
      this.logger.error('notes', 'Could not empty old notes from the trash.', error);
    }
  }
}
