import type { AppLogger } from '../../logging/app-logger';
import { HistoryRecorder } from '../history-recorder';
import type { HistoryStore } from './history-store';

/**
 * The {@link HistoryRecorder} of an ordinary window: visits go to the history store. Writes happen
 * on the storage thread; a failed write is logged rather than interrupting browsing.
 */
export class StoredHistoryRecorder extends HistoryRecorder {
  private isStopped: boolean = false;

  public constructor(
    private readonly store: HistoryStore,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public visited(url: string, title: string): void {
    void this.safely(async (): Promise<void> => this.store.add(url, title));
  }

  public titled(url: string, title: string): void {
    void this.safely(async (): Promise<void> => this.store.retitle(url, title));
  }

  /** Records nothing more, as the app quits. */
  public stop(): void {
    this.isStopped = true;
  }

  private async safely(write: () => Promise<void>): Promise<void> {
    if (this.isStopped) {
      return;
    }
    try {
      await write();
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not record a visit in the history.', error);
    }
  }
}
