import { AccountCapability } from '@shared/accounts/account-capability';
import { getComposeSettingsContract } from '@shared/ipc/contracts/get-compose-settings-contract';
import { listMailSignaturesContract } from '@shared/ipc/contracts/list-mail-signatures-contract';
import { saveComposeSettingsContract } from '@shared/ipc/contracts/save-compose-settings-contract';
import { saveMailSignatureContract } from '@shared/ipc/contracts/save-mail-signature-contract';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import type { MailSignature } from '@shared/mail/mail-signature';

import type { AccountDirectory } from '../../accounts/account-directory';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import type { ComposeSettingsStore } from './compose-settings-store';
import type { MailSignatureStore } from './mail-signature-store';

/**
 * Answers the windows' requests for how the user writes mail: signatures (Settings › Accounts edits
 * them, compose adds them) and where a reply goes.
 */
export class MailSignatureHandlers {
  public constructor(
    private readonly accounts: AccountDirectory,
    private readonly signatures: MailSignatureStore,
    private readonly settings: ComposeSettingsStore,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listMailSignaturesContract, async (): Promise<ReadonlyArray<MailSignature>> =>
      this.signatures.list(await this.accounts.list(AccountCapability.Mail)),
    );
    registry.handle(getComposeSettingsContract, async (): Promise<ComposeSettings> => this.settings.read());
    registry.handle(saveComposeSettingsContract, async (settings: ComposeSettings): Promise<boolean> => {
      await this.settings.save(settings);
      return true;
    });
    registry.handle(saveMailSignatureContract, async (signature: MailSignature): Promise<boolean> => {
      if ((await this.accounts.get(signature.accountId)) === undefined) {
        throw new MailNotFoundError('That account is not connected.');
      }
      await this.signatures.save(signature);
      return true;
    });
  }
}
