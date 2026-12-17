import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import type { CalendarRecord } from '../storage/calendar-record';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { testAccounts } from '../testing/test-accounts';
import { CalendarActions } from './calendar-actions';

describe('CalendarActions', (): void => {
  let bed: CalendarTestBed;
  let registry: ActionRegistry;

  function action(name: string): RegisteredAction {
    const found: RegisteredAction | undefined = registry.get(name);
    if (found === undefined) {
      throw new Error(`${name} is not registered.`);
    }
    return found;
  }

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(testAccounts).start();
    await bed.service.ensureLocalCalendar();
    registry = new ActionRegistry();
    new CalendarActions(bed.service).register(registry);
  });

  it('registers its actions with honest effects', (): void => {
    const effects: Record<string, ActionEffect> = Object.fromEntries(
      registry
        .list(OrbitPartName.Calendar)
        .map((summary: ActionSummary): [string, ActionEffect] => [summary.name, summary.effect]),
    );
    expect(effects).toEqual({
      'calendar.list-events': ActionEffect.Read,
      'calendar.read-event': ActionEffect.Read,
      'calendar.find-free-time': ActionEffect.Read,
      'calendar.add-event': ActionEffect.Change,
      'calendar.book-meeting': ActionEffect.Book,
      'calendar.update-event': ActionEffect.Change,
      'calendar.respond-to-invitation': ActionEffect.Book,
      'calendar.delete-event': ActionEffect.Delete,
      'calendar.import-invitation': ActionEffect.Change,
    });
  });

  it('adds an event and lists it', async (): Promise<void> => {
    await action('calendar.add-event').invoke({
      title: 'Focus time',
      start: '2026-11-24T13:00:00Z',
      end: '2026-11-24T15:00:00Z',
    });
    await expect(
      action('calendar.list-events').invoke({ start: '2026-11-24T00:00:00Z', end: '2026-11-25T00:00:00Z' }),
    ).resolves.toMatchObject({
      timeZone: 'Europe/London',
      events: [{ title: 'Focus time', start: '2026-11-24T13:00:00.000Z', calendarName: 'Orbit', hasAttendees: false }],
    });
  });

  it('reads one event in full, and one date of a repeating one', async (): Promise<void> => {
    const added: unknown = await action('calendar.add-event').invoke({
      title: 'Stand-up',
      start: '2026-11-24T09:00:00Z',
      end: '2026-11-24T09:15:00Z',
      location: 'Room 4',
      notes: 'Bring numbers',
      repeat: { frequency: 'DAILY' },
    });
    const eventId: unknown = Reflect.get(Object(added), 'eventId');

    await expect(action('calendar.read-event').invoke({ eventId })).resolves.toMatchObject({
      title: 'Stand-up',
      calendarName: 'Orbit',
      location: 'Room 4',
      notes: 'Bring numbers',
      start: '2026-11-24T09:00:00.000Z',
      isRecurring: true,
      attendees: [],
    });
    await expect(
      action('calendar.read-event').invoke({ eventId, occurrenceStart: '2026-11-26T09:00:00Z' }),
    ).resolves.toMatchObject({ start: '2026-11-26T09:00:00Z', end: '2026-11-26T09:15:00.000Z' });
  });

  it('never lets add-event invite anyone', async (): Promise<void> => {
    await expect(
      action('calendar.add-event').invoke({
        title: 'Sneaky',
        start: '2026-11-24T13:00:00Z',
        end: '2026-11-24T14:00:00Z',
        attendees: [{ email: 'someone@example.com' }],
      }),
    ).rejects.toThrow();
  });

  it('books meetings only on a calendar whose server sends invitations', async (): Promise<void> => {
    const input: Record<string, unknown> = {
      title: 'Review',
      start: '2026-11-24T13:00:00Z',
      end: '2026-11-24T14:00:00Z',
      attendees: [{ email: 'sam@contoso.com' }],
    };
    await expect(action('calendar.book-meeting').invoke(input)).rejects.toThrow('Microsoft, Google or iCloud');
    const outlook: CalendarRecord = {
      id: bed.ids.calendarId(),
      source: CalendarSourceKind.Microsoft,
      accountId: testAccounts[0]?.id,
      remoteId: 'cal',
      name: 'Calendar',
      color: CalendarColor.Blue,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 1,
    };
    await bed.calendars.save(outlook);
    await expect(action('calendar.book-meeting').invoke({ ...input, calendarId: outlook.id })).resolves.toMatchObject({
      title: 'Review',
    });
    expect(await bed.outbox.count()).toBe(1);
  });

  it('will not change a meeting with other people', async (): Promise<void> => {
    const imported: unknown = await action('calendar.import-invitation').invoke({
      ics: 'BEGIN:VCALENDAR\r\nMETHOD:REQUEST\r\nBEGIN:VEVENT\r\nUID:x\r\nDTSTART:20261125T140000Z\r\nORGANIZER:mailto:alex@contoso.com\r\nATTENDEE:mailto:matthew@outlook.com\r\nEND:VEVENT\r\nEND:VCALENDAR',
    });
    expect(imported).toMatchObject({ isNew: true });
    const eventId: unknown = Reflect.get(Object(imported), 'eventId');
    await expect(action('calendar.update-event').invoke({ eventId, title: 'Mine now' })).rejects.toThrow(
      'meeting with other people',
    );
  });

  it('finds free time', async (): Promise<void> => {
    await expect(
      action('calendar.find-free-time').invoke({
        start: '2026-11-24T00:00:00Z',
        end: '2026-11-25T00:00:00Z',
        durationMinutes: 30,
      }),
    ).resolves.toMatchObject({ slots: [{ start: '2026-11-24T09:00:00.000Z', end: '2026-11-24T17:30:00.000Z' }] });
  });
});
