import { copyTextContract } from '@shared/ipc/contracts/copy-text-contract';
import { getAppInfoContract } from '@shared/ipc/contracts/get-app-info-contract';
import { openExternalContract } from '@shared/ipc/contracts/open-external-contract';
import { showLicencesContract } from '@shared/ipc/contracts/show-licences-contract';
import type { AppInfo } from '@shared/models/app-info';
import type { CopyTextRequest } from '@shared/models/copy-text-request';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';

import type { LicencesFolder } from '../../app/licences-folder';
import type { ClipboardWriter } from '../../browser/window/clipboard-writer';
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
    private readonly clipboard: ClipboardWriter,
    private readonly licences: LicencesFolder,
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
    registry.handle(copyTextContract, async (request: CopyTextRequest): Promise<boolean> => {
      this.clipboard.writeText(request.text);
      return Promise.resolve(true);
    });
    registry.handle(showLicencesContract, async (): Promise<boolean> => this.licences.show());
  }
}
