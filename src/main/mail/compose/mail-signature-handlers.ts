import { AccountCapability } from '@shared/accounts/account-capability';
import { listMailSignaturesContract } from '@shared/ipc/contracts/list-mail-signatures-contract';
import { saveMailSignatureContract } from '@shared/ipc/contracts/save-mail-signature-contract';
import type { MailSignature } from '@shared/mail/mail-signature';

import type { AccountDirectory } from '../../accounts/account-directory';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import type { MailSignatureStore } from './mail-signature-store';

/**
 * Answers the windows' requests for signatures: Settings › Accounts edits them, compose adds them.
 */
export class MailSignatureHandlers {
  public constructor(
    private readonly accounts: AccountDirectory,
    private readonly signatures: MailSignatureStore,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listMailSignaturesContract, async (): Promise<ReadonlyArray<MailSignature>> =>
      this.signatures.list(await this.accounts.list(AccountCapability.Mail)),
    );
    registry.handle(saveMailSignatureContract, async (signature: MailSignature): Promise<boolean> => {
      if ((await this.accounts.get(signature.accountId)) === undefined) {
        throw new MailNotFoundError('That account is not connected.');
      }
      await this.signatures.save(signature);
      return true;
    });
  }
}
