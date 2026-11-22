import { MailSendFailure } from '@shared/mail/mail-send-failure';
import { PretendSendRefusedError } from '@shared/mail/pretend/pretend-send-refused-error';

import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import { NetworkError } from '../../net/network-error';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { MailThrottledError } from './mail-throttled-error';

/**
 * Says why a send failed, in the few words a window may hear: never the error's own message, which
 * can carry addresses or a service's answer.
 * @param error What sending threw.
 * @returns Returns the kind of failure.
 */
export function classifySendFailure(error: unknown): MailSendFailure {
  if (error instanceof NetworkError) {
    return MailSendFailure.Offline;
  }
  if (error instanceof AccountSignInRequiredError) {
    return MailSendFailure.SignInRequired;
  }
  if (error instanceof MailThrottledError) {
    return MailSendFailure.Throttled;
  }
  if (error instanceof PretendSendRefusedError) {
    return MailSendFailure.Refused;
  }
  if (error instanceof UnexpectedResponseError) {
    if (error.status === 401 || error.status === 403) {
      return MailSendFailure.SignInRequired;
    }
    if (error.status >= 400 && error.status < 500) {
      return MailSendFailure.Refused;
    }
  }
  return MailSendFailure.Failed;
}
