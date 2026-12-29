import * as z from 'zod';

import type { AddressMenuRequest } from '../../browser/address-menu-request';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows the address bar's right-click menu at the pointer: cut, copy, paste, Paste and Go and
 * select all. The main process carries out what is chosen.
 */
export const showAddressMenuContract: InvokeContract<AddressMenuRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserShowAddressMenu,
  request: z.strictObject({ hasSelection: z.boolean() }),
  response: emptyResponseSchema,
};
