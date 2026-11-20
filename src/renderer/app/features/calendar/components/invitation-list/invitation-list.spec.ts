import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewCalendar } from '../../../../core/platform/preview-calendar';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import type { InvitationAnswer } from './invitation-answer';
import { InvitationList } from './invitation-list';

describe('InvitationList', (): void => {
  let fixture: ComponentFixture<InvitationList>;
  let invitations: ReadonlyArray<CalendarOccurrence>;

  beforeEach(async (): Promise<void> => {
    invitations = await new PreviewCalendar().listInvitations();
    fixture = TestBed.createComponent(InvitationList);
    fixture.componentRef.setInput('invitations', invitations);
    fixture.componentRef.setInput('timeZone', 'Europe/London');
    await fixture.whenStable();
  });

  it('accepts an invitation', (): void => {
    const seen: Array<InvitationAnswer> = [];
    fixture.componentInstance.answer.subscribe((answer: InvitationAnswer): void => {
      seen.push(answer);
    });
    const invitation: CalendarOccurrence | undefined = invitations[0];
    queryByTestId(fixture, `accept-${invitation?.eventId ?? ''}`)?.click();
    expect(seen).toEqual([{ occurrence: invitation, response: InvitationResponse.Accept }]);
  });
});
