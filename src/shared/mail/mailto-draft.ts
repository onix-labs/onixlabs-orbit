/**
 * What a `mailto:` link asks to write, as the compose window's fields take it.
 */
export interface MailtoDraft {
  readonly to: string;
  readonly cc: string;
  readonly bcc: string;
  readonly subject: string;
  readonly body: string;
}
