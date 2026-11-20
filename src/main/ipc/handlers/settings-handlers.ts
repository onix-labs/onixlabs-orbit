import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { settingsChangedContract } from '@shared/ipc/contracts/settings-changed-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';

import type { SettingsStore } from '../../settings/settings-store';
import type { EventPublisher } from '../event-publisher';
import type { IpcRegistry } from '../ipc-registry';

/**
 * Answers the settings requests, and tells every window when the settings change.
 */
export class SettingsHandlers {
  public constructor(
    private readonly store: SettingsStore,
    private readonly events: EventPublisher,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getSettingsContract, async (): Promise<OrbitSettings> => Promise.resolve(this.store.settings));
    registry.handle(updateSettingsContract, async (update: SettingsUpdate): Promise<OrbitSettings> =>
      this.store.update(update),
    );
    this.store.onChanged((settings: OrbitSettings): void => {
      this.events.publish(settingsChangedContract, settings);
    });
  }
}
