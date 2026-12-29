import * as z from 'zod';

import type { MailAddress } from '../../mail/mail-address';
import { mailAddressSchema } from '../../mail/mail-address-schema';
import type { SuggestAddressesRequest } from '../../mail/suggest-addresses-request';
import { suggestAddressesRequestSchema } from '../../mail/suggest-addresses-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Suggests people the user has written to or heard from, for what they have typed.
 */
export const suggestMailAddressesContract: InvokeContract<SuggestAddressesRequest, ReadonlyArray<MailAddress>> = {
  channel: IpcChannel.MailSuggestAddresses,
  request: suggestAddressesRequestSchema,
  response: z.array(mailAddressSchema).max(20),
};
