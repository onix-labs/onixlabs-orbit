import type { ItipMethod } from '@shared/calendar/ical/itip-method';
import type { MailAddress } from '@shared/mail/mail-address';

import type { OutgoingAttachment } from './outgoing-attachment';

/**
 * What goes into an RFC 5322 message Orbit builds (for Gmail, which sends raw messages).
 */
export interface MimeMessageInput {
  readonly from: MailAddress;
  readonly to: ReadonlyArray<MailAddress>;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly bcc: ReadonlyArray<MailAddress>;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly date: Date;
  /** The `Message-ID` of the message replied to. */
  readonly inReplyTo?: string | undefined;
  readonly references?: string | undefined;
  /**
   * An iTIP reply (`METHOD:REPLY`) sent as the message's third alternative, as RFC 6047 asks, so
   * the organiser's calendar records the answer.
   */
  readonly calendarReply?: string | undefined;
  /** The iTIP method of {@link calendarReply}: `REPLY` unless it is an invitation or cancellation. */
  readonly calendarMethod?: ItipMethod | undefined;
  /** Files sent with it, after the text and HTML. */
  readonly attachments?: ReadonlyArray<OutgoingAttachment> | undefined;
  /** The message's own `Message-ID`, for a copy kept in Sent or Drafts to be threaded by. */
  readonly messageId?: string | undefined;
  /** The MIME boundary; random unless a test fixes it. */
  readonly boundary: string;
}
