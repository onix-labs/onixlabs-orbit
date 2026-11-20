import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { viewDays } from '../../layout/view-days';
import { AgendaList } from './agenda-list';

describe('AgendaList', (): void => {
  it('says when nothing is coming up', async (): Promise<void> => {
    const today: CivilDate = { year: 2026, month: 11, day: 20 };
    const fixture: ComponentFixture<AgendaList> = TestBed.createComponent(AgendaList);
    fixture.componentRef.setInput('days', viewDays(CalendarViewKind.Agenda, today, defaultCalendarSettings));
    fixture.componentRef.setInput('today', today);
    fixture.componentRef.setInput('occurrences', []);
    fixture.componentRef.setInput('timeZone', 'Europe/London');
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('Nothing coming up');
  });
});
