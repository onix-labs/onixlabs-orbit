import type { Account } from '@shared/accounts/account';
import { ItipMethod } from '@shared/calendar/ical/itip-method';
import type { IcsEventWrite } from '@shared/calendar/ical/ics-event-write';
import { writeIcsCalendar } from '@shared/calendar/ical/write-ics-calendar';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { InvitationSender } from '@shared/calendar/models/invitation-sender';
import type { RespondRequest } from '@shared/calendar/requests/respond-request';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { MailAddress } from '@shared/mail/mail-address';

import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import type { CalendarAccounts } from '../calendar-accounts';
import { toIcsEventData } from '../mapping/to-ics-event-data';
import type { CalendarRecord } from '../storage/calendar-record';
import type { CalendarStore } from '../storage/calendar-store';
import type { EventRecord } from '../storage/event-record';
import type { EventStore } from '../storage/event-store';
import type { Clock } from '../support/clock';
import { describeMeeting } from './describe-meeting';
import type { MeetingBefore } from './meeting-before';
import { meetingSequence } from './meeting-sequence';
import { suggestedAddressesSchema } from './suggested-addresses-schema';

const sendAction: string = 'mail.send-calendar-message';

function addressOf(person: CalendarPerson): MailAddress {
  return { name: person.name.replace(/[\r\n]/g, ' '), address: person.email };
}

/**
 * Meetings with other people, as the event window sets them up: the people Mail knows, to suggest as
 * attendees are typed, and the invitations of a meeting on one of Orbit's own calendars, which has
 * no server to send them. Those go as standard iTIP emails (RFC 6047) through Mail's
 * `mail.send-calendar-message`, from the account the user chose as organiser. Each is sent because
 * the user saved, deleted or answered in the event window, which is the approval; agents can't
 * reach these (calendar.book-meeting refuses Orbit's own calendars).
 */
export class CalendarMeetings {
  public constructor(
    private readonly actions: ActionRegistry,
    private readonly events: EventStore,
    private readonly calendars: CalendarStore,
    private readonly accounts: CalendarAccounts,
    private readonly clock: Clock,
  ) {}

  /** People to invite for what was typed, from Mail; none when Mail isn't there. */
  public async suggestPeople(query: string): Promise<ReadonlyArray<CalendarPerson>> {
    const action: RegisteredAction | undefined = this.actions.get('mail.suggest-addresses');
    if (action === undefined || query.trim() === '') {
      return [];
    }
    const found: ReadonlyArray<MailAddress> = suggestedAddressesSchema.parse(await action.invoke({ query, limit: 8 }));
    return found.map((address: MailAddress): CalendarPerson => ({
      email: address.address.toLowerCase(),
      name: address.name.slice(0, 200),
    }));
  }

  /** The mail accounts that can send a meeting's invitations; none when Mail can't send them. */
  public async senders(): Promise<ReadonlyArray<InvitationSender>> {
    if (this.actions.get(sendAction) === undefined) {
      return [];
    }
    return (await this.accounts.mailAccounts()).map((account: Account): InvitationSender => ({
      accountId: account.id,
      email: account.email,
      name: account.displayName,
    }));
  }

  /** Who was on the event before a change or delete, when it is one of Orbit's own meetings. */
  public async before(eventId: CalendarEventId): Promise<MeetingBefore | undefined> {
    const record: EventRecord | undefined = await this.events.get(eventId);
    if (record === undefined || !(await this.isOwnMeetingCalendar(record.event))) {
      return undefined;
    }
    return {
      calendarId: record.event.calendarId,
      uid: record.event.uid,
      title: record.event.title,
      attendees: record.event.attendees,
    };
  }

  /**
   * Tells the attendees of a meeting on one of Orbit's own calendars that it was made or changed:
   * the whole series goes, as attendees' calendars expect, and anyone taken off it is told it is
   * cancelled for them.
   * @param saved The event as saved.
   * @param before Who was on it before, for a change.
   * @param notify Whether the user asked for the attendees to be told.
   */
  public async saved(saved: CalendarEvent, before: MeetingBefore | undefined, notify: boolean): Promise<void> {
    if (!notify || saved.organizer === undefined || !(await this.isOwnMeetingCalendar(saved))) {
      return;
    }
    const sender: Account | undefined = await this.senderFor(saved.organizer.email);
    if (sender === undefined) {
      return;
    }
    const series: ReadonlyArray<CalendarEvent> = await this.seriesOf(saved.calendarId, saved.uid);
    const master: CalendarEvent = series[0] ?? saved;
    const current: ReadonlySet<string> = new Set<string>(
      master.attendees.map((attendee: CalendarAttendee): string => attendee.email),
    );
    const removed: ReadonlyArray<CalendarAttendee> = (before?.attendees ?? []).filter(
      (attendee: CalendarAttendee): boolean => !current.has(attendee.email),
    );
    if (master.attendees.length > 0) {
      await this.send(sender, master.attendees, ItipMethod.Request, {
        subject: `${before === undefined ? 'Invitation' : 'Updated invitation'}: ${master.title}`,
        text: describeMeeting(master, before === undefined ? 'You’re invited.' : 'This meeting has changed.'),
        ics: this.calendarOf(series.length > 0 ? series : [saved], ItipMethod.Request),
      });
    }
    if (removed.length > 0) {
      await this.send(sender, removed, ItipMethod.Cancel, {
        subject: `Cancelled: ${master.title}`,
        text: describeMeeting(master, 'You are no longer invited to this meeting.'),
        ics: this.calendarOf([{ ...master, attendees: removed }], ItipMethod.Cancel),
      });
    }
  }

  /**
   * Tells the attendees of a meeting on one of Orbit's own calendars that it was deleted: a
   * cancellation when it is gone, or the series as it now is when only some dates went.
   * @param deleted Who was on it, from {@link before}.
   * @param event The event as it was, for the cancellation's details.
   * @param notify Whether the user asked for the attendees to be told.
   */
  public async deleted(
    deleted: MeetingBefore | undefined,
    event: CalendarEvent | undefined,
    notify: boolean,
  ): Promise<void> {
    if (!notify || deleted === undefined || event?.organizer === undefined || deleted.attendees.length === 0) {
      return;
    }
    const sender: Account | undefined = await this.senderFor(event.organizer.email);
    if (sender === undefined) {
      return;
    }
    const remaining: ReadonlyArray<CalendarEvent> = await this.seriesOf(deleted.calendarId, deleted.uid);
    const first: CalendarEvent | undefined = remaining[0];
    if (first !== undefined) {
      await this.send(sender, first.attendees, ItipMethod.Request, {
        subject: `Updated invitation: ${first.title}`,
        text: describeMeeting(first, 'Some dates of this meeting were cancelled.'),
        ics: this.calendarOf(remaining, ItipMethod.Request),
      });
      return;
    }
    await this.send(sender, deleted.attendees, ItipMethod.Cancel, {
      subject: `Cancelled: ${event.title}`,
      text: describeMeeting(event, 'This meeting has been cancelled.'),
      ics: this.calendarOf([{ ...event, attendees: deleted.attendees }], ItipMethod.Cancel),
    });
  }

  /**
   * Sends the answer to an invitation kept only in Orbit to its organiser, from the user's account
   * the invitation was sent to, with the user's note.
   * @param request The answer the user gave.
   * @param result What the calendar made of it.
   * @returns Returns the result, saying whether the reply went.
   */
  public async replied(request: RespondRequest, result: RespondResult): Promise<RespondResult> {
    if (result.replyIcs === undefined || result.replyTo === undefined) {
      return result;
    }
    const invited: ReadonlySet<string> = new Set<string>(
      result.event.attendees.map((attendee: CalendarAttendee): string => attendee.email.toLowerCase()),
    );
    const sender: Account | undefined = (await this.accounts.mailAccounts()).find((account: Account): boolean =>
      invited.has(account.email.toLowerCase()),
    );
    if (sender === undefined || this.actions.get(sendAction) === undefined) {
      return result;
    }
    const answers: Readonly<Record<string, string>> = {
      accept: 'Accepted',
      tentative: 'Tentatively accepted',
      decline: 'Declined',
    };
    const answer: string = answers[request.response] ?? 'Answered';
    const comment: string = request.comment?.trim() ?? '';
    await this.send(sender, [{ email: result.replyTo, name: '' }], ItipMethod.Reply, {
      subject: `${answer}: ${result.event.title}`,
      text: comment === '' ? `${answer}.` : `${answer}.\n\n${comment}`,
      ics: result.replyIcs,
    });
    return { ...result, isReplySent: true };
  }

  private async send(
    sender: Account,
    people: ReadonlyArray<CalendarPerson>,
    method: ItipMethod,
    content: Readonly<Record<'subject' | 'text' | 'ics', string>>,
  ): Promise<void> {
    const action: RegisteredAction | undefined = this.actions.get(sendAction);
    if (action === undefined) {
      return;
    }
    const to: ReadonlyArray<MailAddress> = people
      .filter((person: CalendarPerson): boolean => person.email.toLowerCase() !== sender.email.toLowerCase())
      .map(addressOf);
    if (to.length === 0) {
      return;
    }
    await action.invoke({ accountId: sender.id, to, method, ...content });
  }

  private calendarOf(series: ReadonlyArray<CalendarEvent>, method: ItipMethod): string {
    const now: number = this.clock.now();
    const sequence: number = meetingSequence(now);
    return writeIcsCalendar(
      series.map((event: CalendarEvent): IcsEventWrite => ({
        // The user's own reminder stays theirs; a cancellation says so in its status.
        event: {
          ...toIcsEventData(event, sequence),
          reminderMinutes: undefined,
          isCancelled: method === ItipMethod.Cancel,
        },
      })),
      { method, now },
    );
  }

  private async seriesOf(calendarId: CalendarEvent['calendarId'], uid: string): Promise<ReadonlyArray<CalendarEvent>> {
    return (await this.events.series(calendarId, uid)).map((record: EventRecord): CalendarEvent => record.event);
  }

  private async senderFor(email: string): Promise<Account | undefined> {
    if (this.actions.get(sendAction) === undefined) {
      return undefined;
    }
    return (await this.accounts.mailAccounts()).find(
      (account: Account): boolean => account.email.toLowerCase() === email.toLowerCase(),
    );
  }

  private async isOwnMeetingCalendar(event: CalendarEvent): Promise<boolean> {
    if (event.isInvitation) {
      return false;
    }
    const calendar: CalendarRecord | undefined = await this.calendars.get(event.calendarId);
    return calendar?.source === CalendarSourceKind.Local;
  }
}
