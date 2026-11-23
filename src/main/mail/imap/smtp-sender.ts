/**
 * Sends a whole message to a mail server over SMTP.
 */
export abstract class SmtpSender {
  /**
   * @param from The address the message is from, for the envelope.
   * @param to Every recipient, To, Cc and Bcc alike, for the envelope.
   * @param raw The message, in MIME.
   */
  public abstract send(from: string, to: ReadonlyArray<string>, raw: string): Promise<void>;

  /** Signs in and out again, to tell whether the settings and password work. */
  public abstract verify(): Promise<void>;
}
