import type { MailSendFailure } from './mail-send-failure';

/**
 * Whether a message was sent and, when it was not, why. A failed send is an answer, not an error,
 * so the compose window can say what went wrong and keep everything the user wrote.
 */
export interface MailSendResult {
  readonly isSent: boolean;
  readonly failure?: MailSendFailure | undefined;
  /** Sent with no connection: it waits in the outbox and goes when the connection is back. */
  readonly isQueued?: boolean | undefined;
}
