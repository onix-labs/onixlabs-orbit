import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Switch } from './switch';
import { SwitchHarness } from './testing/switch-harness';

describe('Switch', (): void => {
  let fixture: ComponentFixture<Switch>;
  let harness: SwitchHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Switch);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, SwitchHarness);
  });

  it('is announced as a switch', (): void => {
    expect(hostElement(fixture).querySelector('[role="switch"]')).not.toBeNull();
  });

  it('turns on and off when the user toggles it', async (): Promise<void> => {
    const changes: Array<boolean> = [];
    fixture.componentInstance.registerOnChange((value: boolean): void => {
      changes.push(value);
    });
    await harness.toggle();
    expect(await harness.isOn()).toBe(true);
    await harness.toggle();
    expect(changes).toEqual([true, false]);
  });

  it('shows the value a form writes', async (): Promise<void> => {
    fixture.componentInstance.writeValue(true);
    expect(await harness.isOn()).toBe(true);
  });

  it('is disabled by its input', async (): Promise<void> => {
    fixture.componentRef.setInput('disabled', true);
    expect(await harness.isDisabled()).toBe(true);
  });
});
