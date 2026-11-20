import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { RadioGroup } from './radio-group';
import type { RadioOption } from './radio-option';
import { RadioGroupHarness } from './testing/radio-group-harness';

const panes: ReadonlyArray<RadioOption> = [
  { value: 'right', label: 'On the right' },
  { value: 'bottom', label: 'Below' },
  { value: 'off', label: 'Off', disabled: true },
];

describe('RadioGroup', (): void => {
  let fixture: ComponentFixture<RadioGroup>;
  let harness: RadioGroupHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(RadioGroup);
    fixture.componentRef.setInput('label', 'Reading pane');
    fixture.componentRef.setInput('options', panes);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, RadioGroupHarness);
  });

  it('is a radio group named by its label', async (): Promise<void> => {
    const group: Element | null = hostElement(fixture).querySelector('[role="radiogroup"]');
    const labelId: string | null | undefined = group?.getAttribute('aria-labelledby');
    expect(hostElement(fixture).querySelector(`#${labelId ?? 'none'}`)?.textContent).toBe('Reading pane');
    expect(await harness.getLabel()).toBe('Reading pane');
  });

  it('tells the form what the user chooses', async (): Promise<void> => {
    const changes: Array<string> = [];
    fixture.componentInstance.registerOnChange((value: string): void => {
      changes.push(value);
    });
    await harness.choose('bottom');
    expect(changes).toEqual(['bottom']);
    expect(await harness.getValue()).toBe('bottom');
  });

  it('shows the value a form writes', async (): Promise<void> => {
    fixture.componentInstance.writeValue('right');
    expect(await harness.getValue()).toBe('right');
  });

  it('disables the options that are disabled', async (): Promise<void> => {
    expect(await harness.getDisabledValues()).toEqual(['off']);
    fixture.componentInstance.setDisabledState(true);
    expect(await harness.getDisabledValues()).toEqual(['right', 'bottom', 'off']);
  });
});
