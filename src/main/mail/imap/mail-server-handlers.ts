import type { ConnectMailServerRequest } from '@shared/accounts/connect-mail-server-request';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { connectMailServerContract } from '@shared/ipc/contracts/connect-mail-server-contract';
import { guessMailServersContract } from '@shared/ipc/contracts/guess-mail-servers-contract';
import type { GuessMailServersRequest } from '@shared/mail/guess-mail-servers-request';
import type { MailServerGuess } from '@shared/mail/mail-server-guess';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailServerAccounts } from './mail-server-accounts';

/**
 * Answers connecting a mail-server account, and suggesting its servers.
 */
export class MailServerHandlers {
  public constructor(private readonly accounts: MailServerAccounts) {}

  public register(registry: IpcRegistry): void {
    registry.handle(connectMailServerContract, async (request: ConnectMailServerRequest): Promise<SignInResult> =>
      this.accounts.connect(request),
    );
    registry.handle(guessMailServersContract, async (request: GuessMailServersRequest): Promise<MailServerGuess> =>
      Promise.resolve(this.accounts.guess(request.email)),
    );
  }
}
