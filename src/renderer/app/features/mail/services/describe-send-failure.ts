import { MailSendFailure } from '@shared/mail/mail-send-failure';

const descriptions: ReadonlyMap<MailSendFailure, string> = new Map<MailSendFailure, string>([
  [MailSendFailure.Offline, 'Orbit could not reach your mail service. Check your internet connection, then try again.'],
  [
    MailSendFailure.SignInRequired,
    'Your account needs you to sign in again. Sign in from Mail or Settings › Accounts, then try again.',
  ],
  [
    MailSendFailure.Refused,
    'Your mail service would not send this message. Check the addresses, and that it isn’t too large, then try again.',
  ],
  [
    MailSendFailure.TooLarge,
    'The attachments are larger than your mail service takes in one message. Remove some, or send them in more than one message.',
  ],
  [
    MailSendFailure.AttachmentMissing,
    'A file you added is no longer waiting to be sent, as when Orbit restarted. Remove it and add it again.',
  ],
  [MailSendFailure.Throttled, 'Your mail service asked Orbit to slow down. Wait a minute, then try again.'],
  [MailSendFailure.Failed, 'Something went wrong sending this message. Try again in a moment.'],
]);

/**
 * Says in plain words why a message wasn't sent.
 * @param failure Why.
 * @returns Returns a sentence or two for the compose window.
 */
export function describeSendFailure(failure: MailSendFailure | undefined): string {
  return descriptions.get(failure ?? MailSendFailure.Failed) ?? 'Something went wrong sending this message.';
}
