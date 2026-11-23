import { clearMailDownloadsContract } from '@shared/ipc/contracts/clear-mail-downloads-contract';
import { getMailStorageContract } from '@shared/ipc/contracts/get-mail-storage-contract';
import { setMailStorageLimitContract } from '@shared/ipc/contracts/set-mail-storage-limit-contract';
import type { MailStorage } from '@shared/mail/mail-storage';
import type { StorageLimitRequest } from '@shared/mail/storage-limit-request';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailService } from '../mail-service';

/**
 * Settings › Accounts's downloaded-mail limit and its Clear button.
 */
export class MailStorageHandlers {
  public constructor(private readonly mail: MailService) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getMailStorageContract, async (): Promise<MailStorage> => this.mail.storage());
    registry.handle(setMailStorageLimitContract, async (request: StorageLimitRequest): Promise<boolean> =>
      this.mail.setStorageLimit(request.limitMegabytes),
    );
    registry.handle(clearMailDownloadsContract, async (): Promise<boolean> => this.mail.clearDownloads());
  }
}
