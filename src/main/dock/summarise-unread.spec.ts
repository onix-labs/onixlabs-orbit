import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { describe, expect, it } from 'vitest';

import { summariseUnread } from './summarise-unread';
import type { UnreadSignals } from './unread-signals';
import type { UnreadSummary } from './unread-summary';

/** A combination of signals, and what each source makes of it, as `[count, hasUnread]`. */
interface Case {
  readonly signals: UnreadSignals;
  readonly expected: Readonly<Record<DockUnreadSource, readonly [number, boolean]>>;
}

function signals(
  titleCount: number,
  badgeCount: number,
  hasBadgeFlag: boolean,
  notificationCount: number,
): UnreadSignals {
  return { titleCount, badgeCount, hasBadgeFlag, notificationCount };
}

// Every combination: a title count of 0 or 3; no badge, a badge of 5, or a badge without a number;
// 0 or 2 notifications.
const cases: ReadonlyArray<Case> = [
  {
    signals: signals(0, 0, false, 0),
    expected: {
      automatic: [0, false],
      title: [0, false],
      badge: [0, false],
      notifications: [0, false],
      none: [0, false],
    },
  },
  {
    signals: signals(0, 0, false, 2),
    expected: {
      automatic: [2, true],
      title: [0, false],
      badge: [0, false],
      notifications: [2, true],
      none: [0, false],
    },
  },
  {
    signals: signals(0, 5, false, 0),
    expected: {
      automatic: [5, true],
      title: [0, false],
      badge: [5, true],
      notifications: [0, false],
      none: [0, false],
    },
  },
  {
    signals: signals(0, 5, false, 2),
    expected: { automatic: [5, true], title: [0, false], badge: [5, true], notifications: [2, true], none: [0, false] },
  },
  {
    signals: signals(0, 0, true, 0),
    expected: {
      automatic: [0, true],
      title: [0, false],
      badge: [0, true],
      notifications: [0, false],
      none: [0, false],
    },
  },
  {
    signals: signals(0, 0, true, 2),
    expected: { automatic: [2, true], title: [0, false], badge: [0, true], notifications: [2, true], none: [0, false] },
  },
  {
    signals: signals(3, 0, false, 0),
    expected: {
      automatic: [3, true],
      title: [3, true],
      badge: [0, false],
      notifications: [0, false],
      none: [0, false],
    },
  },
  {
    signals: signals(3, 0, false, 2),
    expected: { automatic: [3, true], title: [3, true], badge: [0, false], notifications: [2, true], none: [0, false] },
  },
  {
    signals: signals(3, 5, false, 0),
    expected: { automatic: [5, true], title: [3, true], badge: [5, true], notifications: [0, false], none: [0, false] },
  },
  {
    signals: signals(3, 5, false, 2),
    expected: { automatic: [5, true], title: [3, true], badge: [5, true], notifications: [2, true], none: [0, false] },
  },
  {
    signals: signals(3, 0, true, 0),
    expected: { automatic: [3, true], title: [3, true], badge: [0, true], notifications: [0, false], none: [0, false] },
  },
  {
    signals: signals(3, 0, true, 2),
    expected: { automatic: [3, true], title: [3, true], badge: [0, true], notifications: [2, true], none: [0, false] },
  },
];

describe('summariseUnread', (): void => {
  describe.each(Object.values(DockUnreadSource))('from %s', (source: DockUnreadSource): void => {
    it.each(cases)(
      'reads title $signals.titleCount, badge $signals.badgeCount, dot $signals.hasBadgeFlag, notifications $signals.notificationCount',
      ({ signals: given, expected }: Case): void => {
        const [count, hasUnread] = expected[source];
        expect(summariseUnread(given, source)).toEqual<UnreadSummary>({ count, hasUnread });
      },
    );
  });
});
