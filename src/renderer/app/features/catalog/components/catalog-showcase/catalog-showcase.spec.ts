import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ChipHarness } from '@pebble/components/chip/testing/chip-harness';
import { ListHarness } from '@pebble/components/list/testing/list-harness';
import { RangeHarness } from '@pebble/components/range/testing/range-harness';
import { SwitchHarness } from '@pebble/components/switch/testing/switch-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { ToastMessage } from '@pebble/services/toast-message';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';

import { CatalogShowcase } from './catalog-showcase';

describe('CatalogShowcase', (): void => {
  let fixture: ComponentFixture<CatalogShowcase>;
  let loader: HarnessLoader;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(CatalogShowcase);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  afterEach((): void => {
    TestBed.inject(PebbleToasts).clear();
  });

  it('drives a typed reactive form with Pebble controls', async (): Promise<void> => {
    const name: TextFieldHarness = await loader.getHarness(TextFieldHarness);
    await name.setValue('Grace Hopper');
    await (await loader.getHarness(SwitchHarness)).toggle();
    await (await loader.getHarness(RangeHarness)).setValue(150);
    await fixture.whenStable();
    const preview: string = queryByTestId(fixture, 'form-value')?.textContent ?? '';
    expect(preview).toContain('"name": "Grace Hopper"');
    expect(preview).toContain('"blockTrackers": true');
    expect(preview).toContain('"zoom": 150');
  });

  it('shows a form error once the field is left invalid', async (): Promise<void> => {
    const fields: Array<TextFieldHarness> = await loader.getAllHarnesses(TextFieldHarness);
    const labels: Array<string> = await Promise.all(
      fields.map(async (field: TextFieldHarness): Promise<string> => field.getLabel()),
    );
    const email: TextFieldHarness | undefined = fields[labels.indexOf('Email')];
    await email?.setValue('not-an-email');
    await email?.blur();
    expect(await email?.getError()).toBe('That is not an email address.');
  });

  it('removes a tag', async (): Promise<void> => {
    const tags: Array<ChipHarness> = await loader.getAllHarnesses(ChipHarness);
    await tags[0]?.remove();
    const remaining: Array<string> = await Promise.all(
      (await loader.getAllHarnesses(ChipHarness)).map(async (chip: ChipHarness): Promise<string> => chip.getText()),
    );
    expect(remaining).not.toContain('Work');
  });

  it('opens the message the user picks', async (): Promise<void> => {
    const list: ListHarness = await loader.getHarness(ListHarness);
    await (await list.getItem(2)).click();
    expect(await (await list.getItem(2)).isSelected()).toBe(true);
    expect(await (await list.getItem(0)).isSelected()).toBe(false);
  });

  it('shows a toast', async (): Promise<void> => {
    const button: HTMLButtonElement | undefined = Array.from(
      hostElement(fixture).querySelectorAll<HTMLButtonElement>('button'),
    ).find((candidate: HTMLButtonElement): boolean => candidate.textContent.trim() === 'Toast: success');
    button?.click();
    await fixture.whenStable();
    expect(
      TestBed.inject(PebbleToasts)
        .toasts()
        .map((toast: ToastMessage): string => toast.message),
    ).toEqual(['A success toast']);
  });
});
