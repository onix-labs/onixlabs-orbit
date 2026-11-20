import type { DialogRef } from '@angular/cdk/dialog';
import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { CatalogSampleDialog } from './catalog-sample-dialog';

describe('CatalogSampleDialog', (): void => {
  let loader: HarnessLoader;
  let ref: DialogRef<string, CatalogSampleDialog>;

  beforeEach((): void => {
    // Any fixture anchors the harness environment; the dialog itself is drawn in the overlay.
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    ref = TestBed.inject(PebbleDialog).open<string, undefined, CatalogSampleDialog>(CatalogSampleDialog, {
      label: 'Add a calendar',
    });
  });

  it('closes with the name typed into it', async (): Promise<void> => {
    const result: Promise<string | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await dialog.getHarness(TextFieldHarness)).setValue('Holidays');
    await dialog.clickAction('Add');
    await expect(result).resolves.toBe('Holidays');
  });

  it('closes with nothing when cancelled', async (): Promise<void> => {
    const result: Promise<string | undefined> = firstValueFrom(ref.closed);
    await (await loader.getHarness(DialogHarness)).clickAction('Cancel');
    await expect(result).resolves.toBeUndefined();
  });
});
