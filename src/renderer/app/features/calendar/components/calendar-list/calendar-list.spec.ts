import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewCalendar } from '../../../../core/platform/preview-calendar';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { CalendarList } from './calendar-list';

describe('CalendarList', (): void => {
  let fixture: ComponentFixture<CalendarList>;
  let calendars: ReadonlyArray<CalendarSummary>;

  beforeEach(async (): Promise<void> => {
    calendars = await new PreviewCalendar().listCalendars();
    fixture = TestBed.createComponent(CalendarList);
    fixture.componentRef.setInput('calendars', calendars);
    await fixture.whenStable();
  });

  it('groups calendars by where they come from, with To-dos after them', (): void => {
    const headings: ReadonlyArray<string> = [...hostElement(fixture).querySelectorAll('.calendars__heading')].map(
      (element: Element): string => element.textContent.trim(),
    );
    expect(headings).toEqual(['Orbit', 'you@outlook.com', 'you@icloud.com', 'Subscriptions', 'Other']);
  });

  it('asks to show or hide a calendar', (): void => {
    const seen: Array<CalendarSummary> = [];
    fixture.componentInstance.toggleCalendar.subscribe((calendar: CalendarSummary): void => {
      seen.push(calendar);
    });
    const first: CalendarSummary | undefined = calendars[0];
    if (first === undefined) {
      throw new Error('No calendar.');
    }
    const toggle: HTMLElement | undefined = queryByTestId(fixture, `toggle-${first.id}`);
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
    toggle?.click();
    expect(seen).toEqual([first]);
  });

  it('asks to show or hide the to-dos, which start hidden', async (): Promise<void> => {
    let asked: number = 0;
    fixture.componentInstance.toggleTodos.subscribe((): void => {
      asked += 1;
    });
    const toggle: HTMLElement | undefined = queryByTestId(fixture, 'toggle-todos');
    expect(toggle?.getAttribute('aria-pressed')).toBe('false');
    toggle?.click();
    expect(asked).toBe(1);

    fixture.componentRef.setInput('showsTodos', true);
    await fixture.whenStable();

    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
    expect(toggle?.getAttribute('aria-label')).toBe('Hide to-dos');
  });
});
