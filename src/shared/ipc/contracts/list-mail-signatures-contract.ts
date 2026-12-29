import * as z from 'zod';

import type { MailSignature } from '../../mail/mail-signature';
import { mailSignatureSchema } from '../../mail/mail-signature-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists every account's signature.
 */
export const listMailSignaturesContract: InvokeContract<EmptyRequest, ReadonlyArray<MailSignature>> = {
  channel: IpcChannel.MailListSignatures,
  request: emptyRequestSchema,
  response: z.array(mailSignatureSchema).max(100),
};
