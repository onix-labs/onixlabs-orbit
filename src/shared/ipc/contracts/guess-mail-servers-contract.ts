import type { GuessMailServersRequest } from '../../mail/guess-mail-servers-request';
import { guessMailServersRequestSchema } from '../../mail/guess-mail-servers-request-schema';
import type { MailServerGuess } from '../../mail/mail-server-guess';
import { mailServerGuessSchema } from '../../mail/mail-server-guess-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * The servers Orbit suggests for an address, for the user to check before connecting.
 */
export const guessMailServersContract: InvokeContract<GuessMailServersRequest, MailServerGuess> = {
  channel: IpcChannel.AccountsGuessMailServers,
  request: guessMailServersRequestSchema,
  response: mailServerGuessSchema,
};
