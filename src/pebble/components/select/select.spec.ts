import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Select } from './select';
import type { SelectOption } from './select-option';
import { SelectHarness } from './testing/select-harness';

const accounts: ReadonlyArray<SelectOption> = [
  { value: 'work', label: 'Work' },
  { value: 'home', label: 'Home' },
];

describe('Select', (): void => {
  let fixture: ComponentFixture<Select>;
  let harness: SelectHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Select);
    fixture.componentRef.setInput('label', 'Account');
    fixture.componentRef.setInput('options', accounts);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, SelectHarness);
  });

  it('lists its options', async (): Promise<void> => {
    expect(await harness.getLabel()).toBe('Account');
    expect(await harness.getOptionLabels()).toEqual(['Work', 'Home']);
  });

  it('offers a placeholder when it has one', async (): Promise<void> => {
    fixture.componentRef.setInput('placeholder', 'Choose an account');
    expect(await harness.getOptionLabels()).toEqual(['Choose an account', 'Work', 'Home']);
    expect(await harness.getValue()).toBe('');
  });

  it('tells the form what the user chooses', async (): Promise<void> => {
    const changes: Array<string> = [];
    fixture.componentInstance.registerOnChange((value: string): void => {
      changes.push(value);
    });
    await harness.choose('home');
    expect(changes).toEqual(['home']);
  });

  it('shows the value a form writes', async (): Promise<void> => {
    fixture.componentInstance.writeValue('home');
    expect(await harness.getValue()).toBe('home');
  });
});
