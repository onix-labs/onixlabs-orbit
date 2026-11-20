import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Checkbox } from './checkbox';
import { CheckboxHarness } from './testing/checkbox-harness';

describe('Checkbox', (): void => {
  let fixture: ComponentFixture<Checkbox>;
  let harness: CheckboxHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Checkbox);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, CheckboxHarness);
  });

  it('starts unchecked', async (): Promise<void> => {
    expect(await harness.isChecked()).toBe(false);
  });

  it('emits and tells the form when the user toggles it', async (): Promise<void> => {
    const seen: Array<boolean> = [];
    const changes: Array<boolean> = [];
    fixture.componentInstance.value.subscribe((value: boolean): void => {
      seen.push(value);
    });
    fixture.componentInstance.registerOnChange((value: boolean): void => {
      changes.push(value);
    });
    await harness.toggle();
    await harness.toggle();
    expect(seen).toEqual([true, false]);
    expect(changes).toEqual([true, false]);
  });

  it('shows the value a form writes', async (): Promise<void> => {
    fixture.componentInstance.writeValue(true);
    expect(await harness.isChecked()).toBe(true);
  });

  it('can be partly checked', async (): Promise<void> => {
    fixture.componentRef.setInput('indeterminate', true);
    expect(await harness.isIndeterminate()).toBe(true);
  });

  it('is disabled by its form', async (): Promise<void> => {
    fixture.componentInstance.setDisabledState(true);
    expect(await harness.isDisabled()).toBe(true);
  });
});
