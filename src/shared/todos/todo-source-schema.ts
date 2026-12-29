import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AccountId } from '../accounts/account-id';
import { isAccountId } from '../accounts/is-account-id';
import { webAddressSchema } from '../browser/web-address-schema';
import { isMailMessageId } from '../mail/is-mail-message-id';
import type { MailMessageId } from '../mail/mail-message-id';
import type { TodoSource } from './todo-source';
import { TodoSourceKind } from './todo-source-kind';

/**
 * Checks a {@link TodoSource}: an email of an account, or an `http`/`https` address. Anything
 * else (a `file:` or `javascript:` address, another kind) is refused, wherever it comes from.
 */
export const todoSourceSchema: ZodType<TodoSource> = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal(TodoSourceKind.Mail),
    // Strings checked as ids: agents read the JSON Schema, which a custom check can't describe.
    accountId: z
      .string()
      .max(100)
      .transform((value: string, context: z.RefinementCtx): AccountId => {
        if (isAccountId(value)) {
          return value;
        }
        context.addIssue({ code: 'custom', message: 'Not an account id.' });
        return z.NEVER;
      }),
    messageId: z
      .string()
      .max(1024)
      .transform((value: string, context: z.RefinementCtx): MailMessageId => {
        if (isMailMessageId(value)) {
          return value;
        }
        context.addIssue({ code: 'custom', message: 'Not a message id.' });
        return z.NEVER;
      }),
    subject: z.string().max(1000),
    from: z.string().max(320),
    receivedAt: z.iso.datetime({ offset: true }),
  }),
  z.strictObject({
    kind: z.literal(TodoSourceKind.Web),
    url: webAddressSchema,
    title: z.string().max(1000),
  }),
]);
