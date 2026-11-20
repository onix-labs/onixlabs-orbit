import { SyncTimer } from './sync-timer';

/**
 * {@link SyncTimer} over `setTimeout`. The timer does not keep the app alive on its own.
 */
export class NodeSyncTimer extends SyncTimer {
  public after(milliseconds: number, run: () => void): () => void {
    const timer: NodeJS.Timeout = setTimeout(run, milliseconds);
    timer.unref();
    return (): void => {
      clearTimeout(timer);
    };
  }
}
