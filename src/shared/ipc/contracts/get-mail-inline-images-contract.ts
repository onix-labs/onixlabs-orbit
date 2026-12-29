import * as z from 'zod';

import type { InlineImage } from '../../mail/inline-image';
import { inlineImageSchema } from '../../mail/inline-image-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * The pictures a message carries and shows in place, so the reading pane can show them without
 * fetching anything from the internet.
 */
export const getMailInlineImagesContract: InvokeContract<MessageRef, ReadonlyArray<InlineImage>> = {
  channel: IpcChannel.MailGetInlineImages,
  request: messageRefSchema,
  response: z.array(inlineImageSchema).max(50),
};
