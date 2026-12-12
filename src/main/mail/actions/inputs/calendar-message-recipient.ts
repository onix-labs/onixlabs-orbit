/**
 * Someone an iTIP message goes to, as `mail.send-calendar-message` takes them.
 */
export interface CalendarMessageRecipient {
  readonly name: string;
  readonly address: string;
}
