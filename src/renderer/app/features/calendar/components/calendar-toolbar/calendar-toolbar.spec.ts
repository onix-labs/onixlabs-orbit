import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { viewShortcuts } from '../../pages/calendar-page/calendar-shortcut';
import { CalendarToolbar } from './calendar-toolbar';
import { viewOptions } from './view-options';

describe('CalendarToolbar', (): void => {
  let fixture: ComponentFixture<CalendarToolbar>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(CalendarToolbar);
    fixture.componentRef.setInput('title', '16 – 22 November 2026');
    fixture.componentRef.setInput('view', CalendarViewKind.Week);
    await fixture.whenStable();
  });

  it('shows the range and emits navigation', (): void => {
    let steps: number = 0;
    fixture.componentInstance.next.subscribe((): void => {
      steps++;
    });
    expect(queryByTestId(fixture, 'calendar-title')?.textContent.trim()).toBe('16 – 22 November 2026');
    queryByTestId(fixture, 'next')?.click();
    expect(steps).toBe(1);
  });

  it('asks to print or save the view', (): void => {
    const seen: Array<string> = [];
    fixture.componentInstance.print.subscribe((): void => {
      seen.push('print');
    });
    fixture.componentInstance.savePdf.subscribe((): void => {
      seen.push('pdf');
    });

    queryByTestId(fixture, 'print')?.click();
    queryByTestId(fixture, 'save-pdf')?.click();

    expect(seen).toEqual(['print', 'pdf']);
  });

  it('gives each view an icon for a narrow toolbar, and names its own shortcut in the hint', (): void => {
    for (const [key, view] of viewShortcuts) {
      const value: string = view;
      const option: SegmentedOption | undefined = viewOptions.find(
        (candidate: SegmentedOption): boolean => candidate.value === value,
      );

      expect(option?.icon, view).toBeDefined();
      expect(option?.hint, view).toBe(`${option?.label ?? ''} (${key.toUpperCase()})`);
    }
    expect(viewOptions.length).toBe(viewShortcuts.size);
  });

  it('emits the view the user picks', async (): Promise<void> => {
    const seen: Array<CalendarViewKind> = [];
    fixture.componentInstance.viewChange.subscribe((view: CalendarViewKind): void => {
      seen.push(view);
    });
    queryInputByTestId(fixture, `segment-${CalendarViewKind.Month}`)?.click();
    await fixture.whenStable();
    expect(seen).toEqual([CalendarViewKind.Month]);
  });
});
