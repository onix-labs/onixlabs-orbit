import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { SelectHarness } from '@pebble/components/select/testing/select-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { isStagedEventFileId } from '@shared/calendar/files/is-staged-event-file-id';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { StagedEventFileId } from '@shared/calendar/files/staged-event-file-id';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { formatMailMessageLink } from '@shared/mail/format-mail-message-link';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { Weekday } from '@shared/calendar/time/weekday';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewCalendar } from '../../../../core/platform/preview-calendar';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { EventDialog } from './event-dialog';
import { EventDialogAction } from './event-dialog-action';
import type { EventDialogData } from './event-dialog-data';
import type { EventDialogResult } from './event-dialog-result';

async function field(dialog: DialogHarness, label: string): Promise<TextFieldHarness> {
  for (const harness of await dialog.getAllHarnesses(TextFieldHarness)) {
    if ((await harness.getLabel()) === label) {
      return harness;
    }
  }
  throw new Error(`No field labelled ${label}.`);
}

async function select(dialog: DialogHarness, label: string): Promise<SelectHarness> {
  for (const harness of await dialog.getAllHarnesses(SelectHarness)) {
    if ((await harness.getLabel()) === label) {
      return harness;
    }
  }
  throw new Error(`No select labelled ${label}.`);
}

describe('EventDialog', (): void => {
  let loader: HarnessLoader;
  let calendars: ReadonlyArray<CalendarSummary>;
  let preview: PreviewCalendar;
  let bridge: PreviewOrbitBridge;

  function open(data: Partial<EventDialogData>): DialogRef<EventDialogResult, EventDialog> {
    const first: CalendarSummary | undefined = calendars[0];
    if (first === undefined) {
      throw new Error('No calendar.');
    }
    return TestBed.inject(PebbleDialog).open<EventDialogResult, EventDialogData, EventDialog>(EventDialog, {
      data: {
        calendars,
        settings: defaultCalendarSettings,
        timeZone: 'Europe/London',
        defaultCalendarId: first.id,
        start: '2026-11-24T10:00:00.000Z',
        end: '2026-11-24T11:00:00.000Z',
        isAllDay: false,
        ...data,
      },
      label: 'Event',
    });
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'mail', children: [] }]), { provide: OrbitBridge, useValue: bridge }],
    });
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    preview = new PreviewCalendar(Date.parse('2026-11-20T09:00:00Z'));
    calendars = await preview.listCalendars();
  });

  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('saves a new event with its title and times', async (): Promise<void> => {
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field(dialog, 'Title')).setValue('Coffee');
    await (await field(dialog, 'Invite people')).setValue('Sam@Example.com');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      action: EventDialogAction.Save,
      save: {
        scope: EditScope.Series,
        draft: {
          title: 'Coffee',
          start: '2026-11-24T10:00:00.000Z',
          end: '2026-11-24T11:00:00.000Z',
          timeZone: 'Europe/London',
          attendees: [{ email: 'sam@example.com', name: '', isOptional: false }],
          reminderMinutes: 15,
        },
      },
    });
  });

  it('saves a second reminder beside the first', async (): Promise<void> => {
    calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
      index === 0 ? { ...calendar, source: CalendarSourceKind.Google } : calendar,
    );
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    document.querySelector<HTMLButtonElement>('[data-testid="event-add-reminder"]')?.click();
    await flushAsync();
    await (await select(dialog, 'Another reminder')).choose('60');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: { draft: { reminderMinutes: 60, moreReminderMinutes: [15] } },
    });
  });

  it('offers no second reminder on an Outlook calendar, which keeps one', async (): Promise<void> => {
    calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
      index === 0 ? { ...calendar, source: CalendarSourceKind.Microsoft } : calendar,
    );
    open({});
    await loader.getHarness(DialogHarness);
    expect(document.querySelector('[data-testid="event-add-reminder"]')).toBeNull();
  });

  it('saves categories typed in and the event’s own colour', async (): Promise<void> => {
    calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
      index === 0 ? { ...calendar, source: CalendarSourceKind.ICloud } : calendar,
    );
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field(dialog, 'Categories')).setValue('Work, Travel');
    document.querySelector<HTMLButtonElement>('[data-testid="event-add-category"]')?.click();
    await flushAsync();
    await (await select(dialog, 'Colour')).choose('teal');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: { draft: { categories: ['Work', 'Travel'], color: 'teal' } },
    });
  });

  it('offers the Outlook account’s categories in their colours, and saves one picked', async (): Promise<void> => {
    calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
      index === 0
        ? {
            ...calendar,
            source: CalendarSourceKind.Microsoft,
            categories: [{ name: 'Board', color: '#3e7bd6' }, { name: 'Plain' }],
          }
        : calendar,
    );
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const offers: ReadonlyArray<HTMLElement> = Array.from(
      document.querySelectorAll<HTMLElement>('[data-testid="offer-category"]'),
    );
    expect(offers.map((offer: HTMLElement): string => offer.textContent.trim())).toEqual(['Board', 'Plain']);

    offers[0]?.querySelector('button')?.click();
    await flushAsync();

    const chip: HTMLElement | null = document.querySelector('[data-testid="event-category"]');
    expect(chip?.textContent).toContain('Board');
    expect(chip?.querySelector<HTMLElement>('.labels__dot')?.style.backgroundColor).toBe('rgb(62, 123, 214)');
    expect(document.querySelectorAll('[data-testid="offer-category"]')).toHaveLength(1);
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({ save: { draft: { categories: ['Board'] } } });
  });

  it('offers no list where the account has none, as without the permission', async (): Promise<void> => {
    calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
      index === 0 ? { ...calendar, source: CalendarSourceKind.Microsoft } : calendar,
    );
    open({});
    await loader.getHarness(DialogHarness);

    expect(document.querySelector('[data-testid="event-categories"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="event-category-offers"]')).toBeNull();
  });

  it('offers Google colours but no categories on a Google calendar', async (): Promise<void> => {
    calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
      index === 0 ? { ...calendar, source: CalendarSourceKind.Google } : calendar,
    );
    open({});
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(document.querySelector('[data-testid="event-categories"]')).toBeNull();
    expect(await (await select(dialog, 'Colour')).getOptionLabels()).not.toContain('Teal');
  });

  it('saves a flight whose end is typed on its destination’s clock', async (): Promise<void> => {
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await select(dialog, 'Ends in time zone')).choose('America/New_York');
    await (await field(dialog, 'Ends')).setValue('2026-11-24');
    const times: Array<TextFieldHarness> = [];
    for (const harness of await dialog.getAllHarnesses(TextFieldHarness)) {
      if ((await harness.getLabel()) === 'At') {
        times.push(harness);
      }
    }
    await times[1]?.setValue('13:00');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: {
        draft: {
          start: '2026-11-24T10:00:00.000Z',
          end: '2026-11-24T18:00:00.000Z',
          timeZone: 'Europe/London',
          endTimeZone: 'America/New_York',
        },
      },
    });
  });

  it('shows an event’s end on the clock of the zone it ends in', async (): Promise<void> => {
    const event: CalendarEvent = await preview.getEvent({
      eventId:
        (await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-30T00:00:00Z' }))[0]?.eventId ??
        missing(),
    });
    open({
      event: {
        ...event,
        isAllDay: false,
        start: '2026-11-26T10:00:00.000Z',
        end: '2026-11-26T18:00:00.000Z',
        timeZone: 'Europe/London',
        endTimeZone: 'America/New_York',
        recurrence: undefined,
        isReadOnly: false,
        isInvitation: false,
      },
    });
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const ats: Array<string> = [];
    for (const harness of await dialog.getAllHarnesses(TextFieldHarness)) {
      if ((await harness.getLabel()) === 'At') {
        ats.push(await harness.getValue());
      }
    }
    expect(ats).toEqual(['10:00', '13:00']);
  });

  it('shows formatted notes safely and saves them formatted', async (): Promise<void> => {
    const event: CalendarEvent = await preview.getEvent({
      eventId:
        (await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-30T00:00:00Z' }))[0]?.eventId ??
        missing(),
    });
    const ref: DialogRef<EventDialogResult, EventDialog> = open({
      event: {
        ...event,
        isReadOnly: false,
        isInvitation: false,
        notes: 'Agenda',
        notesHtml: '<p><b>Agenda</b><img src="https://tracker.example/x.gif"><script>alert(1)</script></p>',
      },
    });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await flushAsync();
    const notes: HTMLElement | null = document.querySelector('[data-testid="event-notes-formatted"]');
    expect(notes?.innerHTML).toBe('<p><b>Agenda</b></p>');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: { draft: { notes: 'Agenda', notesHtml: '<p><b>Agenda</b></p>' } },
    });
  });

  it('starts formatting plain notes, a paragraph a line', async (): Promise<void> => {
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    document.querySelector<HTMLButtonElement>('[data-testid="event-format-notes"]')?.click();
    await flushAsync();
    expect(document.querySelector('[data-testid="event-notes-formatted"]')).not.toBeNull();
    await dialog.clickAction('Save');
    const saved: EventDialogResult | undefined = await result;
    // Paragraphs alone aren't formatting, so nothing formatted is kept.
    expect(saved?.save?.draft.notesHtml).toBeUndefined();
  });

  it('starts a new event with what an email handed over, and saves it', async (): Promise<void> => {
    const notes: string = `From an email from Sam.\nOpen it in Orbit: ${formatMailMessageLink({ accountId: 'account-1', messageId: 'm-1' })}`;
    const ref: DialogRef<EventDialogResult, EventDialog> = open({
      prefill: {
        title: 'Budget review',
        notes,
        attendees: [{ email: 'sam@example.com', name: 'Sam', isOptional: false }],
      },
    });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(await (await field(dialog, 'Title')).getValue()).toBe('Budget review');
    expect(await dialog.getBodyText()).toContain('Sam <sam@example.com>');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: {
        draft: {
          title: 'Budget review',
          notes,
          attendees: [{ email: 'sam@example.com', name: 'Sam', isOptional: false }],
        },
      },
    });
  });

  it('opens the email an event was made from, from its notes', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    const event: CalendarEvent = await preview.getEvent({
      eventId:
        (await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-30T00:00:00Z' }))[0]?.eventId ??
        missing(),
    });
    const ref: DialogRef<EventDialogResult, EventDialog> = open({
      event: {
        ...event,
        notes: `Open it in Orbit: ${formatMailMessageLink({ accountId: 'account-1', messageId: 'm-1' })}`,
      },
    });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    await loader.getHarness(DialogHarness);
    document.querySelector<HTMLElement>('[data-testid="event-open-email"]')?.click();
    await expect(result).resolves.toBeUndefined();
    await flushAsync();
    expect(router.url).toBe('/mail?openAccount=account-1&openMessage=m-1');
  });

  it('offers no email to open when the notes link to none', async (): Promise<void> => {
    open({});
    await loader.getHarness(DialogHarness);
    expect(document.querySelector('[data-testid="event-open-email"]')).toBeNull();
  });

  it('refuses an end before the start', async (): Promise<void> => {
    open({ start: '2026-11-24T10:00:00.000Z', end: '2026-11-24T10:00:00.000Z' });
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await dialog.clickAction('Save');
    expect(await dialog.getBodyText()).toContain('must end after it starts');
  });

  it('answers an invitation', async (): Promise<void> => {
    const invitation: CalendarOccurrence | undefined = (await preview.listInvitations())[0];
    if (invitation === undefined) {
      throw new Error('No invitation.');
    }
    const event: CalendarEvent = await preview.getEvent({ eventId: invitation.eventId });
    const ref: DialogRef<EventDialogResult, EventDialog> = open({ event, occurrence: invitation });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(await dialog.getHeading()).toBe('Invitation');
    expect(await dialog.getBodyText()).toContain('Alex Price');
    await dialog.clickAction('Accept');
    await expect(result).resolves.toEqual({
      action: EventDialogAction.Respond,
      respond: { eventId: event.id, response: InvitationResponse.Accept },
    });
  });

  it('asks Outlook for a Teams call when the switch is on', async (): Promise<void> => {
    const outlook: CalendarSummary | undefined = calendars.find(
      (calendar: CalendarSummary): boolean => calendar.source === CalendarSourceKind.Microsoft,
    );
    const ref: DialogRef<EventDialogResult, EventDialog> = open({ defaultCalendarId: outlook?.id ?? missing() });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(await dialog.getBodyText()).toContain('Add a Teams call');

    document.querySelector<HTMLInputElement>('[data-testid="event-video-call"] input')?.click();
    await dialog.clickAction('Save');

    await expect(result).resolves.toMatchObject({ save: { draft: { addVideoCall: true, onlineMeetingUrl: '' } } });
  });

  it('saves people with their names, and those who are optional', async (): Promise<void> => {
    const ref: DialogRef<EventDialogResult, EventDialog> = open({
      prefill: {
        title: 'Planning',
        notes: '',
        attendees: [{ email: 'sam@example.com', name: 'Sam', isOptional: false }],
      },
    });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);

    document.querySelector<HTMLButtonElement>('[data-testid="attendee-role"]')?.click();
    await (await field(dialog, 'Invite people')).setValue('Ada Lovelace <ada@example.com>');
    await dialog.clickAction('Save');

    await expect(result).resolves.toMatchObject({
      save: {
        draft: {
          attendees: [
            { email: 'sam@example.com', name: 'Sam', isOptional: true },
            { email: 'ada@example.com', name: 'Ada Lovelace', isOptional: false },
          ],
        },
      },
    });
  });

  it('answers an Outlook invitation with a note and a new time', async (): Promise<void> => {
    const invitation: CalendarOccurrence | undefined = (await preview.listInvitations())[0];
    const event: CalendarEvent = await preview.getEvent({ eventId: invitation?.eventId ?? missing() });
    const ref: DialogRef<EventDialogResult, EventDialog> = open({ event, occurrence: invitation });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const comment: HTMLTextAreaElement | null = document.querySelector('[data-testid="invitation-comment"] textarea');
    if (comment !== null) {
      comment.value = 'Could we start an hour later?';
      comment.dispatchEvent(new Event('input'));
    }
    document.querySelector<HTMLInputElement>('[data-testid="invitation-propose"] input')?.click();
    await dialog.getBodyText();

    await dialog.clickAction('Maybe');

    const answer: EventDialogResult | undefined = await result;
    expect(answer?.respond).toMatchObject({
      eventId: event.id,
      response: InvitationResponse.Tentative,
      comment: 'Could we start an hour later?',
      proposedStart: event.start,
      proposedEnd: event.end,
    });
  });

  it('moves a meeting to another time from the scheduling view', async (): Promise<void> => {
    const ref: DialogRef<EventDialogResult, EventDialog> = open({
      prefill: {
        title: 'Planning',
        notes: '',
        attendees: [{ email: 'sam@example.com', name: 'Sam', isOptional: false }],
      },
    });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    document.querySelector<HTMLButtonElement>('[data-testid="schedule-toggle"]')?.click();
    await flushAsync();
    expect(await dialog.getBodyText()).toContain('Sam');

    document
      .querySelector<HTMLElement>('[data-testid="schedule-band"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(await (await field(dialog, 'At')).getValue()).toBe('10:15');
    await dialog.clickAction('Save');

    await expect(result).resolves.toMatchObject({
      save: { draft: { start: '2026-11-24T10:15:00.000Z', end: '2026-11-24T11:15:00.000Z' } },
    });
  });

  it('deletes one occurrence of a series', async (): Promise<void> => {
    const standup: CalendarOccurrence | undefined = (
      await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-23T00:00:00Z' })
    ).find((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Standup');
    if (standup === undefined) {
      throw new Error('No standup.');
    }
    const event: CalendarEvent = await preview.getEvent({ eventId: standup.eventId });
    const ref: DialogRef<EventDialogResult, EventDialog> = open({ event, occurrence: standup });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    await (await loader.getHarness(DialogHarness)).clickAction('Delete');
    await expect(result).resolves.toEqual({
      action: EventDialogAction.Delete,
      remove: { eventId: event.id, scope: EditScope.Occurrence, occurrenceStart: standup.occurrenceStart },
    });
  });

  it('keeps a whole Outlook or Google series in its calendar, and lets one occurrence move', async (): Promise<void> => {
    const standup: CalendarOccurrence | undefined = (
      await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-23T00:00:00Z' })
    ).find((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Standup');
    if (standup === undefined) {
      throw new Error('No standup.');
    }
    const event: CalendarEvent = { ...(await preview.getEvent({ eventId: standup.eventId })), isSeriesInstance: true };
    open({ event, occurrence: standup });
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const calendar: SelectHarness = await select(dialog, 'Calendar');
    expect(await calendar.isDisabled()).toBe(false);

    document.querySelector<HTMLInputElement>('[data-testid="segment-series"]')?.click();

    expect(await calendar.isDisabled()).toBe(true);
    expect(await dialog.getBodyText()).toContain('stays in its own calendar');
  });

  it('builds a custom repeat and says it in words', async (): Promise<void> => {
    const ref: DialogRef<EventDialogResult, EventDialog> = open({});
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await select(dialog, 'Repeat')).choose('builder');
    await (await field(dialog, 'Every')).setValue('2');
    await (await select(dialog, 'Unit')).choose(RecurrenceFrequency.Weekly);
    document.querySelector<HTMLElement>('[data-testid="repeat-day-TH"]')?.click();
    await (await select(dialog, 'Ends')).choose('after');
    await (await field(dialog, 'Times')).setValue('6');

    expect(await dialog.getBodyText()).toContain('Every 2 weeks on Tue and Thu, 6 times');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: {
        draft: {
          recurrence: {
            frequency: RecurrenceFrequency.Weekly,
            interval: 2,
            count: 6,
            byDay: [{ weekday: Weekday.Tuesday }, { weekday: Weekday.Thursday }],
          },
        },
      },
    });
  });

  it('offers "this and following" for a repeating event', async (): Promise<void> => {
    const standup: CalendarOccurrence | undefined = (
      await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-23T00:00:00Z' })
    ).find((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Standup');
    if (standup === undefined) {
      throw new Error('No standup.');
    }
    const event: CalendarEvent = await preview.getEvent({ eventId: standup.eventId });
    const ref: DialogRef<EventDialogResult, EventDialog> = open({ event, occurrence: standup });
    const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    document.querySelector<HTMLInputElement>('[data-testid="segment-following"]')?.click();
    await (await field(dialog, 'Title')).setValue('Standup (new time)');
    await dialog.clickAction('Save');
    await expect(result).resolves.toMatchObject({
      save: { eventId: event.id, scope: EditScope.Following, occurrenceStart: standup.occurrenceStart },
    });
  });

  describe('files', (): void => {
    const agenda: StagedEventFile = {
      id: stagedId('1'),
      name: 'Agenda.pdf',
      contentType: 'application/pdf',
      size: 2048,
    };

    function withSource(source: CalendarSourceKind): void {
      calendars = calendars.map((calendar: CalendarSummary, index: number): CalendarSummary =>
        index === 0 ? { ...calendar, source } : calendar,
      );
    }

    async function addChosen(): Promise<void> {
      bridge.calendar.filesToChoose = [agenda];
      document.querySelector<HTMLButtonElement>('[data-testid="event-attachments-add"]')?.click();
      await flushAsync();
    }

    it('adds chosen files to a new Outlook event, sent with it when saved', async (): Promise<void> => {
      withSource(CalendarSourceKind.Microsoft);
      const ref: DialogRef<EventDialogResult, EventDialog> = open({});
      const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
      const dialog: DialogHarness = await loader.getHarness(DialogHarness);
      await addChosen();
      expect(await dialog.getBodyText()).toContain('Agenda.pdf');
      expect(await dialog.getBodyText()).toContain('Added when you save');

      await dialog.clickAction('Save');

      await expect(result).resolves.toMatchObject({
        save: { attachments: { add: [agenda.id], remove: [] } },
      });
      expect(bridge.calendar.stagedFiles.has(agenda.id)).toBe(true);
    });

    it('lets go of added files when the window is closed without saving', async (): Promise<void> => {
      withSource(CalendarSourceKind.Microsoft);
      const ref: DialogRef<EventDialogResult, EventDialog> = open({});
      const closed: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
      const dialog: DialogHarness = await loader.getHarness(DialogHarness);
      await addChosen();

      await dialog.clickAction('Cancel');
      await closed;
      await flushAsync();

      expect(bridge.calendar.stagedFiles.has(agenda.id)).toBe(false);
    });

    it('takes a dropped file a piece at a time', async (): Promise<void> => {
      withSource(CalendarSourceKind.Microsoft);
      open({});
      await loader.getHarness(DialogHarness);
      // The test browser has no DataTransfer: the drop carries a stand-in with the dropped file.
      const drop: Event = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(drop, 'dataTransfer', {
        value: { files: [new File(['hello world'], 'Notes.txt', { type: 'text/plain' })], types: ['Files'] },
      });
      document.querySelector('app-event-attachments')?.dispatchEvent(drop);
      await flushAsync();
      await flushAsync();

      expect([...bridge.calendar.stagedFiles.values()]).toEqual([11]);
      expect(document.querySelector('[data-testid="event-attachment-pending"]')?.textContent).toContain('Notes.txt');
    });

    it('explains that a Google event takes no files from Orbit', async (): Promise<void> => {
      withSource(CalendarSourceKind.Google);
      open({});
      await loader.getHarness(DialogHarness);
      expect(document.querySelector('[data-testid="event-attachments-add"]')).toBeNull();
      const blocked: HTMLElement | null = document.querySelector('[data-testid="event-attachments-add-blocked"]');
      expect(blocked?.querySelector('button')?.disabled).toBe(true);
      expect(blocked?.querySelector('button')?.getAttribute('aria-label')).toContain(
        'Google Calendar only links files from Google Drive',
      );
    });

    it('keeps the window and what is in it when files go on one date of an Outlook series', async (): Promise<void> => {
      withSource(CalendarSourceKind.Microsoft);
      const standup: CalendarOccurrence | undefined = (
        await preview.listOccurrences({ start: '2026-11-16T00:00:00Z', end: '2026-11-23T00:00:00Z' })
      ).find((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Standup');
      if (standup === undefined) {
        throw new Error('No standup.');
      }
      const event: CalendarEvent = {
        ...(await preview.getEvent({ eventId: standup.eventId })),
        calendarId: calendars[0]?.id ?? missing(),
        isSeriesInstance: true,
      };
      const ref: DialogRef<EventDialogResult, EventDialog> = open({ event, occurrence: standup });
      const result: Promise<EventDialogResult | undefined> = firstValueFrom(ref.closed);
      const dialog: DialogHarness = await loader.getHarness(DialogHarness);
      await addChosen();

      await dialog.clickAction('Save');
      await flushAsync();
      expect(document.querySelector('[data-testid="event-error"]')?.textContent).toContain('whole series');
      expect(document.querySelector('[data-testid="event-attachment-pending"]')?.textContent).toContain('Agenda.pdf');

      document.querySelector<HTMLInputElement>('[data-testid="segment-series"]')?.click();
      await dialog.clickAction('Save');
      await expect(result).resolves.toMatchObject({
        save: { scope: EditScope.Series, attachments: { add: [agenda.id] } },
      });
    });
  });
});

function stagedId(suffix: string): StagedEventFileId {
  const id: string = `event-file-${suffix.padStart(32, '0')}`;
  if (!isStagedEventFileId(id)) {
    throw new Error('Not a staged file id.');
  }
  return id;
}

function missing(): never {
  throw new Error('No event.');
}
