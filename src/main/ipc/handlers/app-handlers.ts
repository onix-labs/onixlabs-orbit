import { getAppInfoContract } from '@shared/ipc/contracts/get-app-info-contract';
import { openExternalContract } from '@shared/ipc/contracts/open-external-contract';
import type { AppInfo } from '@shared/models/app-info';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';

import type { ExternalUrlPolicy } from '../../security/external-url-policy';
import type { ExternalOpener } from '../../security/external-opener';
import type { IpcRegistry } from '../ipc-registry';

/**
 * Answers the requests about the app as a whole.
 */
export class AppHandlers {
  public constructor(
    private readonly info: AppInfo,
    private readonly externalUrls: ExternalUrlPolicy,
    private readonly opener: ExternalOpener,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getAppInfoContract, async (): Promise<AppInfo> => Promise.resolve(this.info));
    registry.handle(openExternalContract, async (request: ExternalUrlRequest): Promise<boolean> => {
      if (!this.externalUrls.isAllowed(request.url)) {
        return false;
      }
      await this.opener.open(request.url);
      return true;
    });
  }
}
