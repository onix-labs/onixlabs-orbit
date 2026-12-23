import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { SelectHarness } from '@pebble/components/select/testing/select-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { AddCalendarDialog } from './add-calendar-dialog';
import type { AddCalendarData } from './add-calendar-data';
import { AddCalendarMode } from './add-calendar-mode';
import type { AddCalendarResult } from './add-calendar-result';
import { holidayCalendarForLocale } from './holiday-calendar-for-locale';
import { holidayCalendars } from './holiday-calendars';

describe('AddCalendarDialog', (): void => {
  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it("adds a calendar of Orbit's own", async (): Promise<void> => {
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    const loader: HarnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<AddCalendarResult, AddCalendarDialog> = TestBed.inject(PebbleDialog).open<
      AddCalendarResult,
      AddCalendarData,
      AddCalendarDialog
    >(AddCalendarDialog, { data: { calendars: [] } });
    const result: Promise<AddCalendarResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await dialog.clickAction('Add');
    expect(await dialog.getBodyText()).toContain('Give the calendar a name');
    await (await dialog.getHarness(TextFieldHarness)).setValue('Running');
    await dialog.clickAction('Add');
    await expect(result).resolves.toMatchObject({
      mode: AddCalendarMode.Create,
      name: 'Running',
      color: CalendarColor.Violet,
    });
  });

  it("subscribes to a country's holidays picked from the list", async (): Promise<void> => {
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    const loader: HarnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<AddCalendarResult, AddCalendarDialog> = TestBed.inject(PebbleDialog).open<
      AddCalendarResult,
      AddCalendarData,
      AddCalendarDialog
    >(AddCalendarDialog, { data: { calendars: [] } });
    const result: Promise<AddCalendarResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);

    const segment: Element | null = document.querySelector('[data-testid="segment-holidays"]');
    if (segment instanceof HTMLElement) {
      segment.click();
    }
    await fixture.whenStable();
    await (await dialog.getHarness(SelectHarness)).choose('NZ');
    await dialog.clickAction('Subscribe');

    await expect(result).resolves.toMatchObject({
      mode: AddCalendarMode.Subscribe,
      name: 'New Zealand holidays',
      url: 'https://calendar.google.com/calendar/ical/en.new_zealand%23holiday%40group.v.calendar.google.com/public/basic.ics',
    });
  });

  it('makes a birthdays calendar from a contacts file, and says when there are none', async (): Promise<void> => {
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    const loader: HarnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<AddCalendarResult, AddCalendarDialog> = TestBed.inject(PebbleDialog).open<
      AddCalendarResult,
      AddCalendarData,
      AddCalendarDialog
    >(AddCalendarDialog, { data: { calendars: [] } });
    const result: Promise<AddCalendarResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const segment: Element | null = document.querySelector('[data-testid="segment-birthdays"]');
    if (segment instanceof HTMLElement) {
      segment.click();
    }
    await fixture.whenStable();
    const choose: (text: string) => void = (text: string): void => {
      const input: Element | null = document.querySelector('[data-testid="contacts-file"]');
      if (input instanceof HTMLInputElement) {
        Object.defineProperty(input, 'files', { configurable: true, value: [new File([text], 'people.vcf')] });
        input.dispatchEvent(new Event('change'));
      }
    };

    choose('BEGIN:VCARD\nFN:Ada\nEND:VCARD\n');
    await expect
      .poll(async (): Promise<string> => dialog.getBodyText())
      .toContain('No one in that file has a birthday.');
    choose('BEGIN:VCARD\nFN:Ada\nBDAY:1815-12-10\nEND:VCARD\n');
    await expect.poll(async (): Promise<string> => dialog.getBodyText()).toContain('people.vcf: 1 birthday');
    await dialog.clickAction('Add');

    const added: AddCalendarResult | undefined = await result;
    expect(added).toMatchObject({ mode: AddCalendarMode.Birthdays, name: 'Birthdays' });
    expect(added?.text).toContain('SUMMARY:Ada’s birthday');
  });

  it("chooses the holidays of the user's own country first", (): void => {
    expect(holidayCalendarForLocale(holidayCalendars, 'en-GB')?.name).toBe('United Kingdom');
    expect(holidayCalendarForLocale(holidayCalendars, 'de')?.name).toBe('Germany');
    expect(holidayCalendarForLocale(holidayCalendars, 'not a locale')?.name).toBe('Australia');
  });
});
