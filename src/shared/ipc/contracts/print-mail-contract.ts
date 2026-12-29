import * as z from 'zod';

import type { PrintRequest } from '../../mail/print-request';
import { printRequestSchema } from '../../mail/print-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Prints a message from the reading pane’s sanitised document, through the system’s print dialog.
 */
export const printMailContract: InvokeContract<PrintRequest, boolean> = {
  channel: IpcChannel.MailPrint,
  request: printRequestSchema,
  response: z.boolean(),
};
