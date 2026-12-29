import { ItipMethod } from '@shared/calendar/ical/itip-method';
import { isEmailAddress } from '@shared/mail/is-email-address';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import type { CalendarMessageRecipient } from './calendar-message-recipient';
import type { SendCalendarMessageActionInput } from './send-calendar-message-action-input';

const oneLine: RegExp = /^[^\r\n]*$/;

const recipientSchema: ZodType<CalendarMessageRecipient> = z.strictObject({
  name: z.string().max(200).regex(oneLine),
  address: z.string().refine(isEmailAddress, 'Not an email address.'),
});

/**
 * Checks a {@link SendCalendarMessageActionInput}: real addresses, one-line names and subject, and
 * an iCalendar text whose METHOD is the one named, so the mail's type and its calendar agree.
 */
export const sendCalendarMessageActionInputSchema: ZodType<SendCalendarMessageActionInput> = z
  .strictObject({
    accountId: actionAccountIdSchema,
    to: z.array(recipientSchema).min(1).max(100),
    method: z.enum(ItipMethod),
    subject: z.string().max(998).regex(oneLine, 'A subject is one line.'),
    text: z.string().max(20_000),
    ics: z.string().max(1_000_000).startsWith('BEGIN:VCALENDAR'),
  })
  .refine((input: SendCalendarMessageActionInput): boolean => input.ics.includes(`\r\nMETHOD:${input.method}\r\n`), {
    message: 'The calendar must carry the method named.',
    path: ['ics'],
  });
