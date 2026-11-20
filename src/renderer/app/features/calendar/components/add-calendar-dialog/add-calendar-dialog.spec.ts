import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { AddCalendarDialog } from './add-calendar-dialog';
import type { AddCalendarData } from './add-calendar-data';
import { AddCalendarMode } from './add-calendar-mode';
import type { AddCalendarResult } from './add-calendar-result';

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
});
