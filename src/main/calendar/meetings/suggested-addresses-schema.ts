import type { MailAddress } from '@shared/mail/mail-address';
import { mailAddressSchema } from '@shared/mail/mail-address-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks what `mail.suggest-addresses` answers, as the calendar reads it.
 */
export const suggestedAddressesSchema: ZodType<ReadonlyArray<MailAddress>> = z.array(mailAddressSchema).max(20);
