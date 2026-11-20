import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { PopoverHarness } from './testing/popover-harness';
import { PopoverTestHost } from './testing/popover-test-host';

describe('Popover', (): void => {
  let fixture: ComponentFixture<PopoverTestHost>;
  let popover: PopoverHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(PopoverTestHost);
    popover = await TestbedHarnessEnvironment.loader(fixture).getHarness(PopoverHarness);
  });

  it('opens and closes from its trigger as a labelled dialog', async (): Promise<void> => {
    expect(await popover.isOpen()).toBe(false);
    await popover.toggle();
    expect(await popover.isOpen()).toBe(true);
    expect(await popover.getLabel()).toBe('Filter mail');
    expect(await popover.getText()).toContain('Show only unread mail.');
    await popover.toggle();
    expect(await popover.isOpen()).toBe(false);
    expect(await popover.getText()).toBeUndefined();
  });

  it('closes on Escape', async (): Promise<void> => {
    await popover.toggle();
    await popover.pressEscape();
    expect(await popover.isOpen()).toBe(false);
  });

  it('closes on a click outside', async (): Promise<void> => {
    await popover.toggle();
    await popover.clickOutside();
    expect(await popover.isOpen()).toBe(false);
  });
});
