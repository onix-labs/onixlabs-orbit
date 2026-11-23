/**
 * Why a message the user wrote was not sent, in terms the window can explain in plain words. The
 * main process never sends more detail than this to a window.
 */
export enum MailSendFailure {
  /** The mail service could not be reached: no connection, or it took too long. */
  Offline = 'offline',
  /** The account's sign-in expired or was revoked. */
  SignInRequired = 'sign-in-required',
  /** The service answered, and would not send it (a bad address, a message too large). */
  Refused = 'refused',
  /** The attachments add up to more than the service takes in one message. */
  TooLarge = 'too-large',
  /** A file added to the message is no longer there to send (Orbit restarted since). */
  AttachmentMissing = 'attachment-missing',
  /** The service asked Orbit to slow down. */
  Throttled = 'throttled',
  /** Anything else. */
  Failed = 'failed',
}
