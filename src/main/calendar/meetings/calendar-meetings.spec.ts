import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActionEffect } from '@shared/actions/action-effect';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { InvitationSender } from '@shared/calendar/models/invitation-sender';
import type { IcsReadResult } from '@shared/calendar/ical/ics-read-result';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import { beforeEach, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { ActionRegistry } from '../../actions/action-registry';
import type { CalendarRecord } from '../storage/calendar-record';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { draftOf } from '../testing/draft-of';
import { testAccounts } from '../testing/test-accounts';
import { CalendarMeetings } from './calendar-meetings';
import type { MeetingBefore } from './meeting-before';

/** What mail was asked to send, as the calendar asked. */
interface SentMessage {
  readonly accountId: string;
  readonly to: ReadonlyArray<Readonly<Record<string, string>>>;
  readonly method: string;
  readonly subject: string;
  readonly text: string;
  readonly ics: string;
}

const sentMessageSchema: z.ZodType<SentMessage> = z.object({
  accountId: z.string(),
  to: z.array(z.record(z.string(), z.string())),
  method: z.string(),
  subject: z.string(),
  text: z.string(),
  ics: z.string(),
});

const ada: CalendarPerson = { email: 'ada@example.com', name: 'Ada Lovelace' };
const grace: CalendarPerson = { email: 'grace@example.com', name: 'Grace Hopper' };

/** A meeting invitation Outlook and Gmail both open as one, as Orbit writes it for this test's meeting. */
const savedInvitation: ReadonlyArray<string> = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//ONIXLabs//Orbit//EN',
  'CALSCALE:GREGORIAN',
  'METHOD:REQUEST',
  'BEGIN:VTIMEZONE',
  'TZID:Europe/London',
];
const savedEvent: ReadonlyArray<string> = [
  'BEGIN:VEVENT',
  'DTSTAMP:20261120T090000Z',
  'DTSTART;TZID=Europe/London:20261124T100000',
  'DTEND;TZID=Europe/London:20261124T110000',
  'SUMMARY:Planning',
  'LOCATION:Room 4',
  'ORGANIZER;CN=Matthew Layton:mailto:matthew@outlook.com',
  'ATTENDEE;CN=Ada Lovelace;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NE',
  ' EDS-ACTION;RSVP=TRUE:mailto:ada@example.com',
  'ATTENDEE;CN=Grace Hopper;CUTYPE=INDIVIDUAL;ROLE=OPT-PARTICIPANT;PARTSTAT=NE',
  ' EDS-ACTION;RSVP=TRUE:mailto:grace@example.com',
  'SEQUENCE:91098000',
  'END:VEVENT',
  'END:VCALENDAR',
];

describe('CalendarMeetings', (): void => {
  let bed: CalendarTestBed;
  let local: CalendarRecord;
  let registry: ActionRegistry;
  let sent: Array<SentMessage>;
  let meetings: CalendarMeetings;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(testAccounts).start();
    local = await bed.service.ensureLocalCalendar();
    sent = [];
    registry = new ActionRegistry();
    registry.register({
      name: 'mail.send-calendar-message',
      part: OrbitPartName.Mail,
      title: 'Send',
      description: 'Records what would be sent.',
      effect: ActionEffect.Send,
      input: sentMessageSchema,
      run: async (input: SentMessage): Promise<boolean> => {
        sent.push(input);
        return Promise.resolve(true);
      },
    });
    registry.register({
      name: 'mail.suggest-addresses',
      part: OrbitPartName.Mail,
      title: 'Suggest',
      description: 'Answers two people.',
      effect: ActionEffect.Read,
      input: z.object({ query: z.string(), limit: z.number() }),
      run: async (): Promise<unknown> =>
        Promise.resolve([
          { name: 'Ada Lovelace', address: 'Ada@Example.com' },
          { name: '', address: 'grace@example.com' },
        ]),
    });
    meetings = new CalendarMeetings(registry, bed.events, bed.calendars, bed.accounts, bed.clock);
  });

  async function invite(people: ReadonlyArray<CalendarPerson> = [ada, grace]): Promise<CalendarEvent> {
    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Planning',
        location: 'Room 4',
        organizerAccountId: 'account-outlook',
        attendees: people.map((person: CalendarPerson): { email: string; name: string; isOptional: boolean } => ({
          email: person.email,
          name: person.name,
          isOptional: person === grace,
        })),
      }),
    });
    await meetings.saved(event, undefined, true);
    return event;
  }

  it('suggests the people Mail knows, by address', async (): Promise<void> => {
    await expect(meetings.suggestPeople('a')).resolves.toEqual([
      { email: 'ada@example.com', name: 'Ada Lovelace' },
      { email: 'grace@example.com', name: '' },
    ]);
    await expect(meetings.suggestPeople('  ')).resolves.toEqual([]);
  });

  it('offers the mail accounts to send invitations from', async (): Promise<void> => {
    await expect(meetings.senders()).resolves.toEqual<ReadonlyArray<InvitationSender>>([
      { accountId: testAccounts[0]?.id ?? missing(), email: 'matthew@outlook.com', name: 'Matthew Layton' },
      { accountId: testAccounts[1]?.id ?? missing(), email: 'matthew@icloud.com', name: 'Matthew Layton' },
    ]);
  });

  it('emails a standard invitation from the account chosen, matching the saved example', async (): Promise<void> => {
    const event: CalendarEvent = await invite();

    expect(event.organizer).toEqual({ email: 'matthew@outlook.com', name: 'Matthew Layton' });
    expect(sent).toHaveLength(1);
    const message: SentMessage | undefined = sent[0];
    expect(message).toMatchObject({
      accountId: 'account-outlook',
      method: 'REQUEST',
      subject: 'Invitation: Planning',
      to: [
        { name: 'Ada Lovelace', address: 'ada@example.com' },
        { name: 'Grace Hopper', address: 'grace@example.com' },
      ],
    });
    expect(message?.text).toContain('When: Tuesday, 24 November 2026 at 10:00 to 11:00 (Europe/London)');
    const lines: ReadonlyArray<string> = (message?.ics ?? '').split('\r\n');
    expect(lines.slice(0, savedInvitation.length)).toEqual(savedInvitation);
    const start: number = lines.indexOf('BEGIN:VEVENT');
    // The UID is the event's own; everything else is as saved.
    expect(lines.slice(start).filter((line: string): boolean => !line.startsWith('UID:'))).toEqual([...savedEvent, '']);
    expect(message?.ics).not.toContain('VALARM');
    // An attendee's calendar reads it as an invitation to them, from the organiser.
    const read: IcsReadResult = readIcsEvents(message?.ics ?? '', {
      fallbackTimeZone: 'UTC',
      ownEmails: ['grace@example.com'],
    });
    expect(read.method).toBe('REQUEST');
    expect(read.events[0]).toMatchObject({
      uid: event.uid,
      isInvitation: true,
      start: '2026-11-24T10:00:00.000Z',
      organizer: { email: 'matthew@outlook.com', name: 'Matthew Layton' },
    });
  });

  it('sends an update to everyone, and a cancellation to anyone taken off', async (): Promise<void> => {
    const event: CalendarEvent = await invite();
    const before: MeetingBefore | undefined = await meetings.before(event.id);
    sent.length = 0;
    bed.clock.time += 60_000;
    const changed: CalendarEvent = await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Planning',
        start: '2026-11-24T11:00:00.000Z',
        end: '2026-11-24T12:00:00.000Z',
        attendees: [{ email: ada.email, name: ada.name, isOptional: false }],
      }),
    });

    await meetings.saved(changed, before, true);

    expect(sent.map((message: SentMessage): string => `${message.method} ${message.subject}`)).toEqual([
      'REQUEST Updated invitation: Planning',
      'CANCEL Cancelled: Planning',
    ]);
    expect(sent[1]?.to).toEqual([{ name: 'Grace Hopper', address: 'grace@example.com' }]);
    expect(sent[1]?.ics).toContain('STATUS:CANCELLED');
    // A later version than the invitation, so calendars take it.
    expect(sent[0]?.ics).toContain('SEQUENCE:91098060');
  });

  it('tells nobody when the user said not to', async (): Promise<void> => {
    const event: CalendarEvent = await invite();
    sent.length = 0;

    await meetings.saved(event, await meetings.before(event.id), false);
    await meetings.deleted(await meetings.before(event.id), event, false);

    expect(sent).toEqual([]);
  });

  it('sends a cancellation when the meeting is deleted', async (): Promise<void> => {
    const event: CalendarEvent = await invite();
    const before: MeetingBefore | undefined = await meetings.before(event.id);
    sent.length = 0;

    await bed.service.deleteEvent({ eventId: event.id, scope: EditScope.Series });
    await meetings.deleted(before, event, true);

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ method: 'CANCEL', subject: 'Cancelled: Planning' });
    expect(sent[0]?.ics).toContain('METHOD:CANCEL');
    expect(sent[0]?.ics).toContain('STATUS:CANCELLED');
  });

  it('leaves account calendars to their servers', async (): Promise<void> => {
    const outlook: CalendarRecord = {
      id: bed.ids.calendarId(),
      source: CalendarSourceKind.Microsoft,
      accountId: testAccounts[0]?.id,
      remoteId: 'AAMk-calendar',
      name: 'Calendar',
      color: CalendarColor.Teal,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 1,
    };
    await bed.calendars.save(outlook);
    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(outlook.id, { attendees: [{ email: ada.email, name: ada.name, isOptional: false }] }),
    });

    await meetings.saved(event, undefined, true);

    expect(sent).toEqual([]);
    await expect(meetings.before(event.id)).resolves.toBeUndefined();
  });

  it('sends nothing when no mail account is the organiser', async (): Promise<void> => {
    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        organizerAccountId: 'account-nobody',
        attendees: [{ email: ada.email, name: ada.name, isOptional: false }],
      }),
    });

    await meetings.saved(event, undefined, true);

    expect(event.organizer).toBeUndefined();
    expect(sent).toEqual([]);
  });

  it('sends the answer to an invitation from the account it was sent to, with the note', async (): Promise<void> => {
    const result: RespondResult = {
      event: {
        ...(await invite([{ email: 'matthew@icloud.com', name: 'Matthew' }])),
        title: 'Board meeting',
        isInvitation: true,
      },
      replyIcs: 'BEGIN:VCALENDAR\r\nMETHOD:REPLY\r\nEND:VCALENDAR\r\n',
      replyTo: 'alex@contoso.com',
    };
    sent.length = 0;

    const answered: RespondResult = await meetings.replied(
      { eventId: result.event.id, response: InvitationResponse.Tentative, comment: 'I may be late.' },
      result,
    );

    expect(answered.isReplySent).toBe(true);
    expect(sent).toEqual([
      {
        accountId: 'account-icloud',
        to: [{ name: '', address: 'alex@contoso.com' }],
        method: 'REPLY',
        subject: 'Tentatively accepted: Board meeting',
        text: 'Tentatively accepted.\n\nI may be late.',
        ics: result.replyIcs,
      },
    ]);
  });
});

function missing(): never {
  throw new Error('Missing.');
}
