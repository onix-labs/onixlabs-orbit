import { describe, expect, it } from 'vitest';

import type { AutoReply } from './auto-reply';
import { AutoReplyAudience } from './auto-reply-audience';
import { AutoReplyState } from './auto-reply-state';
import { isAutoReplyActive } from './is-auto-reply-active';

const scheduled: AutoReply = {
  state: AutoReplyState.Scheduled,
  startsAt: '2026-12-20T09:00:00.000Z',
  endsAt: '2027-01-04T09:00:00.000Z',
  message: 'Away',
  audience: AutoReplyAudience.Everyone,
};

describe('isAutoReplyActive', (): void => {
  it('is active only inside a scheduled reply’s window', (): void => {
    expect(isAutoReplyActive(scheduled, Date.parse('2026-12-19T12:00:00Z'))).toBe(false);
    expect(isAutoReplyActive(scheduled, Date.parse('2026-12-25T12:00:00Z'))).toBe(true);
    expect(isAutoReplyActive(scheduled, Date.parse('2027-01-04T09:00:00Z'))).toBe(false);
  });

  it('follows the state when the reply is simply on or off', (): void => {
    expect(isAutoReplyActive({ ...scheduled, state: AutoReplyState.On }, 0)).toBe(true);
    expect(isAutoReplyActive({ ...scheduled, state: AutoReplyState.Off }, Date.parse('2026-12-25T12:00:00Z'))).toBe(
      false,
    );
  });
});
