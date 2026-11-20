import { describe, expect, it } from 'vitest';

import { summariseUnread } from './summarise-unread';

describe('summariseUnread', (): void => {
  it('takes the larger of the title and badge counts', (): void => {
    expect(summariseUnread({ titleCount: 3, badgeCount: 5, hasBadgeFlag: false, notificationCount: 9 })).toEqual({
      count: 5,
      hasUnread: true,
    });
  });

  it('counts notifications when the site gives no count of its own', (): void => {
    expect(summariseUnread({ titleCount: 0, badgeCount: 0, hasBadgeFlag: false, notificationCount: 2 })).toEqual({
      count: 2,
      hasUnread: true,
    });
  });

  it('shows something unread for a badge without a number', (): void => {
    expect(summariseUnread({ titleCount: 0, badgeCount: 0, hasBadgeFlag: true, notificationCount: 0 })).toEqual({
      count: 0,
      hasUnread: true,
    });
  });

  it('shows nothing when nothing is unread', (): void => {
    expect(summariseUnread({ titleCount: 0, badgeCount: 0, hasBadgeFlag: false, notificationCount: 0 })).toEqual({
      count: 0,
      hasUnread: false,
    });
  });
});
