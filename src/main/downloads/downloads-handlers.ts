import type { DownloadCommandRequest } from '@shared/downloads/download-command-request';
import type { DownloadList } from '@shared/downloads/download-list';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { DownloadSettingsUpdate } from '@shared/downloads/download-settings-update';
import { chooseDownloadFolderContract } from '@shared/ipc/contracts/choose-download-folder-contract';
import { clearFinishedDownloadsContract } from '@shared/ipc/contracts/clear-finished-downloads-contract';
import { downloadSettingsChangedContract } from '@shared/ipc/contracts/download-settings-changed-contract';
import { getDownloadSettingsContract } from '@shared/ipc/contracts/get-download-settings-contract';
import { listDownloadsContract } from '@shared/ipc/contracts/list-downloads-contract';
import { runDownloadCommandContract } from '@shared/ipc/contracts/run-download-command-contract';
import { takeDownloadResumeOfferContract } from '@shared/ipc/contracts/take-download-resume-offer-contract';
import { updateDownloadSettingsContract } from '@shared/ipc/contracts/update-download-settings-contract';

import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { DownloadManager } from './download-manager';
import type { DownloadSettingsStore } from './download-settings-store';
import type { FolderPicker } from './folder-picker';

/**
 * Answers the downloads requests, and tells every window when the download settings change.
 */
export class DownloadsHandlers {
  public constructor(
    private readonly manager: DownloadManager,
    private readonly settings: DownloadSettingsStore,
    private readonly folders: FolderPicker,
    private readonly events: EventPublisher,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listDownloadsContract, async (): Promise<DownloadList> => Promise.resolve(this.manager.list()));
    registry.handle(runDownloadCommandContract, async (request: DownloadCommandRequest): Promise<DownloadList> =>
      this.manager.run(request),
    );
    registry.handle(clearFinishedDownloadsContract, async (): Promise<DownloadList> =>
      Promise.resolve(this.manager.clearFinished()),
    );
    registry.handle(takeDownloadResumeOfferContract, async (): Promise<DownloadList> =>
      Promise.resolve(this.manager.takeResumeOffer()),
    );
    registry.handle(getDownloadSettingsContract, async (): Promise<DownloadSettings> =>
      Promise.resolve(this.settings.settings),
    );
    registry.handle(updateDownloadSettingsContract, async (update: DownloadSettingsUpdate): Promise<DownloadSettings> =>
      this.settings.update(update),
    );
    registry.handle(chooseDownloadFolderContract, async (): Promise<DownloadSettings> => this.chooseFolder());
    this.settings.onChanged((settings: DownloadSettings): void => {
      this.events.publish(downloadSettingsChangedContract, settings);
    });
  }

  private async chooseFolder(): Promise<DownloadSettings> {
    const folder: string | undefined = await this.folders.pick(this.settings.settings.folder);
    return folder === undefined ? this.settings.settings : this.settings.setFolder(folder);
  }
}
