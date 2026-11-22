import { MailSendFailure } from '@shared/mail/mail-send-failure';
import { PretendSendRefusedError } from '@shared/mail/pretend/pretend-send-refused-error';
import { describe, expect, it } from 'vitest';

import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import { NetworkError } from '../../net/network-error';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { classifySendFailure } from './classify-send-failure';
import { MailThrottledError } from './mail-throttled-error';

describe('classifySendFailure', (): void => {
  it('calls an unreachable service offline', (): void => {
    expect(classifySendFailure(new NetworkError('Could not reach graph.microsoft.com.', false))).toBe(
      MailSendFailure.Offline,
    );
  });

  it('asks for a sign-in when the account lapsed or the service refused the token', (): void => {
    expect(classifySendFailure(new AccountSignInRequiredError('microsoft-1'))).toBe(MailSendFailure.SignInRequired);
    expect(classifySendFailure(new UnexpectedResponseError('Gmail answered 401.', 401))).toBe(
      MailSendFailure.SignInRequired,
    );
  });

  it('says the service refused it for other 4xx answers and the pretend inbox’s refusal', (): void => {
    expect(classifySendFailure(new UnexpectedResponseError('Gmail answered 400.', 400))).toBe(MailSendFailure.Refused);
    expect(classifySendFailure(new PretendSendRefusedError('a@b.invalid'))).toBe(MailSendFailure.Refused);
  });

  it('says to slow down when throttled, and falls back to a plain failure', (): void => {
    expect(classifySendFailure(new MailThrottledError(30))).toBe(MailSendFailure.Throttled);
    expect(classifySendFailure(new UnexpectedResponseError('Gmail answered 500.', 500))).toBe(MailSendFailure.Failed);
    expect(classifySendFailure(new Error('surprise'))).toBe(MailSendFailure.Failed);
  });
});
