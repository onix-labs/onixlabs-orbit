import { checkForUpdatesContract } from '@shared/ipc/contracts/check-for-updates-contract';
import { getUpdateStatusContract } from '@shared/ipc/contracts/get-update-status-contract';
import { restartToUpdateContract } from '@shared/ipc/contracts/restart-to-update-contract';
import { updatesChangedContract } from '@shared/ipc/contracts/updates-changed-contract';
import type { UpdateStatus } from '@shared/updates/update-status';

import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { UpdateService } from './update-service';

/**
 * Answers Settings › General about updates, and tells every window as they move along.
 */
export class UpdateHandlers {
  public constructor(
    private readonly service: UpdateService,
    private readonly events: EventPublisher,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getUpdateStatusContract, async (): Promise<UpdateStatus> => Promise.resolve(this.service.status));
    registry.handle(checkForUpdatesContract, async (): Promise<UpdateStatus> => this.service.check(true));
    registry.handle(restartToUpdateContract, async (): Promise<boolean> => Promise.resolve(this.service.restart()));
    this.service.onChanged((status: UpdateStatus): void => {
      this.events.publish(updatesChangedContract, status);
    });
  }
}
