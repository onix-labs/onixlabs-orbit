import { describe, expect, it } from 'vitest';

import { MailSendFailure } from './mail-send-failure';
import { mailSendResultSchema } from './mail-send-result-schema';

describe('mailSendResultSchema', (): void => {
  it('takes a sent message, and a failed one that says why', (): void => {
    expect(mailSendResultSchema.safeParse({ isSent: true }).success).toBe(true);
    expect(mailSendResultSchema.safeParse({ isSent: false, failure: MailSendFailure.Offline }).success).toBe(true);
  });

  it('refuses a failure without a reason, or carrying anything more', (): void => {
    expect(mailSendResultSchema.safeParse({ isSent: false }).success).toBe(false);
    expect(
      mailSendResultSchema.safeParse({ isSent: false, failure: MailSendFailure.Refused, message: 'ada@example.com' })
        .success,
    ).toBe(false);
    expect(mailSendResultSchema.safeParse({ isSent: false, failure: 'exploded' }).success).toBe(false);
  });
});
