import { describe, expect, it } from 'vitest';

import { allReminderMinutes } from './all-reminder-minutes';
import { reminderLeadsOf } from './reminder-leads-of';

describe('reminderLeadsOf and allReminderMinutes', (): void => {
  it('keeps one reminder as the first, with no more', (): void => {
    expect(reminderLeadsOf([15])).toEqual({ reminderMinutes: 15 });
  });

  it('puts the earliest first and drops repeats', (): void => {
    expect(reminderLeadsOf([10, 1440, 10])).toEqual({ reminderMinutes: 1440, moreReminderMinutes: [10] });
  });

  it('has no reminders for an empty list', (): void => {
    expect(reminderLeadsOf([])).toEqual({ reminderMinutes: undefined });
    expect(allReminderMinutes({ reminderMinutes: undefined, moreReminderMinutes: [10] })).toEqual([]);
  });

  it('lists every reminder earliest first', (): void => {
    expect(allReminderMinutes({ reminderMinutes: 10, moreReminderMinutes: [1440, 60] })).toEqual([1440, 60, 10]);
  });
});
