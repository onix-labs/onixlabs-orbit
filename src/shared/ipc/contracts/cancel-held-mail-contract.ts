import * as z from 'zod';

import type { HeldSendRef } from '../../mail/held-send-ref';
import { heldSendRefSchema } from '../../mail/held-send-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Takes back a message held for Undo; answers `false` when it already went.
 */
export const cancelHeldMailContract: InvokeContract<HeldSendRef, boolean> = {
  channel: IpcChannel.MailCancelHeld,
  request: heldSendRefSchema,
  response: z.boolean(),
};
