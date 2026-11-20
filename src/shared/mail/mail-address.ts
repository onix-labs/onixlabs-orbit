/**
 * Someone a message is from or to.
 */
export interface MailAddress {
  /** Their name as the message gives it, or `''`. */
  readonly name: string;
  readonly address: string;
}
