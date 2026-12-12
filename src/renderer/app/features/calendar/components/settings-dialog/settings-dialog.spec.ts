import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { CheckboxHarness } from '@pebble/components/checkbox/testing/checkbox-harness';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { SelectHarness } from '@pebble/components/select/testing/select-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { TimeGridDensity } from '@shared/calendar/models/time-grid-density';
import { Weekday } from '@shared/calendar/time/weekday';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { SettingsDialog } from './settings-dialog';
import type { SettingsDialogData } from './settings-dialog-data';

describe('SettingsDialog', (): void => {
  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('saves a new week start and keeps the rest', async (): Promise<void> => {
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    const loader: HarnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<CalendarSettings, SettingsDialog> = TestBed.inject(PebbleDialog).open<
      CalendarSettings,
      SettingsDialogData,
      SettingsDialog
    >(SettingsDialog, {
      data: {
        settings: defaultCalendarSettings,
        calendars: [],
        status: { accountsAvailable: false, connectedAccounts: 0, isSyncing: false },
      },
    });
    const result: Promise<CalendarSettings | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(await dialog.getBodyText()).toContain('connect those accounts in Settings › Accounts');
    const selects: ReadonlyArray<SelectHarness> = await dialog.getAllHarnesses(SelectHarness);
    await selects[0]?.choose(Weekday.Sunday);
    await dialog.clickAction('Save');
    await expect(result).resolves.toEqual({ ...defaultCalendarSettings, weekStart: Weekday.Sunday });
  });

  it('keeps the hour height and the hour the day opens at', async (): Promise<void> => {
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    const loader: HarnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<CalendarSettings, SettingsDialog> = TestBed.inject(PebbleDialog).open<
      CalendarSettings,
      SettingsDialogData,
      SettingsDialog
    >(SettingsDialog, { data: { settings: defaultCalendarSettings, calendars: [] } });
    const result: Promise<CalendarSettings | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);

    for (const select of await dialog.getAllHarnesses(SelectHarness)) {
      const label: string = await select.getLabel();
      if (label.includes('Hour height')) {
        await select.choose(TimeGridDensity.Spacious);
      } else if (label.includes('open at')) {
        await select.choose('7');
      }
    }
    await dialog.clickAction('Save');

    await expect(result).resolves.toEqual({
      ...defaultCalendarSettings,
      density: TimeGridDensity.Spacious,
      startHour: 7,
    });
  });

  it('turns week numbers on', async (): Promise<void> => {
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    const loader: HarnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<CalendarSettings, SettingsDialog> = TestBed.inject(PebbleDialog).open<
      CalendarSettings,
      SettingsDialogData,
      SettingsDialog
    >(SettingsDialog, { data: { settings: defaultCalendarSettings, calendars: [] } });
    const result: Promise<CalendarSettings | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);

    const boxes: ReadonlyArray<CheckboxHarness> = await dialog.getAllHarnesses(CheckboxHarness);
    for (const box of boxes) {
      if ((await box.getLabel()).trim() === 'Show week numbers') {
        await box.toggle();
      }
    }
    await dialog.clickAction('Save');

    await expect(result).resolves.toEqual({ ...defaultCalendarSettings, showWeekNumbers: true });
  });
});
