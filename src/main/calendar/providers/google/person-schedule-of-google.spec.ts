import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import { describe, expect, it } from 'vitest';

import { personScheduleOfGoogle } from './person-schedule-of-google';

describe('personScheduleOfGoogle', (): void => {
  it('reads the busy times Google gives', (): void => {
    expect(
      personScheduleOfGoogle('ada@example.com', {
        busy: [{ start: '2026-11-24T10:00:00+01:00', end: '2026-11-24T11:00:00+01:00' }],
      }),
    ).toEqual({
      email: 'ada@example.com',
      status: ScheduleStatus.Known,
      busy: [{ start: '2026-11-24T09:00:00.000Z', end: '2026-11-24T10:00:00.000Z', showAs: ShowAs.Busy }],
    });
  });

  it('says unknown, never free, for a calendar Google can’t show', (): void => {
    expect(personScheduleOfGoogle('a@b.example', { errors: [{ domain: 'global', reason: 'notFound' }] }).status).toBe(
      ScheduleStatus.Unknown,
    );
    expect(personScheduleOfGoogle('a@b.example', undefined).status).toBe(ScheduleStatus.Unknown);
  });
});
