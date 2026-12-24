import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { UpdatesApi } from '@shared/ipc/updates-api';
import { UpdateStage } from '@shared/updates/update-stage';
import type { UpdateStatus } from '@shared/updates/update-status';
import type { UpdateStatusListener } from '@shared/updates/update-status-listener';

/**
 * In-memory updates for {@link PreviewOrbitBridge}: a check finds nothing newer unless a test sets
 * {@link found}, and restarts are only counted.
 */
export class PreviewUpdates implements UpdatesApi {
  /** What the next check answers. */
  public found: UpdateStatus = { stage: UpdateStage.UpToDate, checkedAt: '2026-12-24T09:00:00.000Z' };
  public checks: number = 0;
  public restarts: number = 0;
  private status: UpdateStatus = { stage: UpdateStage.Idle };
  private readonly listeners: Set<UpdateStatusListener> = new Set<UpdateStatusListener>();

  public async getStatus(): Promise<UpdateStatus> {
    return Promise.resolve(this.status);
  }

  public async check(): Promise<UpdateStatus> {
    this.checks += 1;
    this.change(this.found);
    return Promise.resolve(this.status);
  }

  public async restart(): Promise<boolean> {
    this.restarts += 1;
    return Promise.resolve(this.status.stage === UpdateStage.Ready);
  }

  public onChanged(listener: UpdateStatusListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Acts as the main process saying how updates stand.
   * @param status How they stand.
   */
  public change(status: UpdateStatus): void {
    this.status = status;
    for (const listener of this.listeners) {
      listener(status);
    }
  }
}
