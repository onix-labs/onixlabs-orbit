import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import type { InvitationSender } from '@shared/calendar/models/invitation-sender';
import type { SuggestPeopleRequest } from '@shared/calendar/requests/suggest-people-request';
import { calendarListInvitationSendersContract } from '@shared/ipc/contracts/calendar-list-invitation-senders-contract';
import { calendarSuggestPeopleContract } from '@shared/ipc/contracts/calendar-suggest-people-contract';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { CalendarMeetings } from './calendar-meetings';

/**
 * Answers the event window's questions while the user sets up a meeting: who to suggest, and
 * which accounts can send the invitations of a meeting on one of Orbit's own calendars.
 */
export class CalendarMeetingHandlers {
  public constructor(private readonly meetings: CalendarMeetings) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      calendarSuggestPeopleContract,
      async (request: SuggestPeopleRequest): Promise<ReadonlyArray<CalendarPerson>> =>
        this.meetings.suggestPeople(request.query),
    );
    registry.handle(calendarListInvitationSendersContract, async (): Promise<ReadonlyArray<InvitationSender>> =>
      this.meetings.senders(),
    );
  }
}
