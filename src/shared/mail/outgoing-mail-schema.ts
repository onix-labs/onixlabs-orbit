import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { ComposeMode } from './compose-mode';
import { localDraftIdSchema } from './local-draft-id-schema';
import { mailAttachmentIdSchema } from './mail-attachment-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import type { OutgoingMail } from './outgoing-mail';
import { recipientSchema } from './recipient-schema';
import { stagedAttachmentIdSchema } from './staged-attachment-id-schema';

/**
 * Checks an {@link OutgoingMail}: a reply or forward names its original, and the subject cannot
 * carry a line break (which would let it add mail headers).
 */
export const outgoingMailSchema: ZodType<OutgoingMail> = z
  .strictObject({
    accountId: accountIdSchema,
    mode: z.enum(ComposeMode),
    original: mailMessageIdSchema.optional(),
    to: z.array(recipientSchema).max(500),
    cc: z.array(recipientSchema).max(500),
    bcc: z.array(recipientSchema).max(500),
    subject: z
      .string()
      .max(998)
      .refine((subject: string): boolean => !/[\r\n]/.test(subject), 'A subject is one line.'),
    body: z.string().max(1024 * 1024),
    isPlainText: z.boolean().optional(),
    attachments: z.array(stagedAttachmentIdSchema).max(100).optional(),
    sendAt: z.iso.datetime({ offset: true }).optional(),
    inlineImages: z.array(stagedAttachmentIdSchema).max(50).optional(),
    forwardedAttachments: z.array(mailAttachmentIdSchema).max(100).optional(),
    draftLocalId: localDraftIdSchema.optional(),
    draftRemoteId: mailMessageIdSchema.optional(),
  })
  .refine(
    (mail: OutgoingMail): boolean => mail.mode === ComposeMode.New || mail.original !== undefined,
    'A reply or forward names the message it answers.',
  );
