import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import { UnsentResolution } from '@shared/calendar/models/unsent-resolution';
import { calendarListUnsentContract } from '@shared/ipc/contracts/calendar-list-unsent-contract';
import { calendarResolveUnsentContract } from '@shared/ipc/contracts/calendar-resolve-unsent-contract';
import { beforeEach, describe, expect, it } from 'vitest';

import { CalendarTestBed } from '../testing/calendar-test-bed';
import type { CalendarRecord } from './calendar-record';
import { OutboxOperation } from './outbox-operation';
import type { UnsentRecord } from './unsent-record';

describe('UnsentStore', (): void => {
  let bed: CalendarTestBed;
  let local: CalendarRecord;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed().start();
    local = await bed.service.ensureLocalCalendar();
  });

  it('reads back a refused change with its payload and the user’s version', async (): Promise<void> => {
    const eventId: ReturnType<typeof bed.ids.eventId> = bed.ids.eventId();
    await bed.unsent.add({
      kind: UnsentChangeKind.Failed,
      calendarId: local.id,
      eventId,
      operation: OutboxOperation.Update,
      payload: { scope: undefined, originalStart: '2026-11-24T10:00:00.000Z' },
      message: 'x'.repeat(2000),
    });

    const [record] = await bed.unsent.list();

    expect(record).toMatchObject({ kind: UnsentChangeKind.Failed, eventId, operation: OutboxOperation.Update });
    expect(record?.message).toHaveLength(500);
    expect(await bed.unsent.failedEventIds()).toEqual(new Set([eventId]));
  });

  it('drops a row whose stored values were tampered with, rather than trusting it', async (): Promise<void> => {
    await bed.database.transaction([
      {
        sql: `INSERT INTO calendar_unsent (kind, calendar_id, event_id, operation, payload, event_data, message, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        parameters: ['shell', local.id, 'event-x', 'update', '{}', null, 'no', '2026-11-20T00:00:00Z'],
      },
      {
        sql: `INSERT INTO calendar_unsent (kind, calendar_id, event_id, operation, payload, event_data, message, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        parameters: ['failed', local.id, 'event-y', 'update', 'not json', '{"title":1}', 'no', '2026-11-20T00:00:00Z'],
      },
    ]);

    const records: ReadonlyArray<UnsentRecord> = await bed.unsent.list();

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ payload: {}, event: undefined });
  });

  it('goes with its calendar', async (): Promise<void> => {
    const work: CalendarRecord = { ...local, id: bed.ids.calendarId(), name: 'Work' };
    await bed.calendars.save(work);
    await bed.unsent.add({
      kind: UnsentChangeKind.Conflict,
      calendarId: work.id,
      eventId: bed.ids.eventId(),
      operation: OutboxOperation.Update,
      payload: {},
      message: 'Changed elsewhere.',
    });

    await bed.calendars.delete(work.id);

    expect(await bed.unsent.list()).toEqual([]);
  });

  it('only lets a window name a change by its number and a known choice', (): void => {
    const contract: typeof calendarResolveUnsentContract = calendarResolveUnsentContract;
    expect(contract.request.safeParse({ id: 3, resolution: UnsentResolution.Retry }).success).toBe(true);
    expect(contract.request.safeParse({ id: 3, resolution: 'run' }).success).toBe(false);
    expect(contract.request.safeParse({ id: '3; DROP TABLE', resolution: UnsentResolution.Retry }).success).toBe(false);
    expect(contract.request.safeParse({ id: 0, resolution: UnsentResolution.Retry }).success).toBe(false);
    expect(contract.request.safeParse({ id: 3.5, resolution: UnsentResolution.Retry }).success).toBe(false);
    expect(
      contract.request.safeParse({ id: 3, resolution: UnsentResolution.Retry, sql: 'DELETE FROM calendar_events' })
        .success,
    ).toBe(false);
    expect(calendarListUnsentContract.response.safeParse([{ id: 1 }]).success).toBe(false);
  });
});
