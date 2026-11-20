import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { PopoverHarness } from '../popover/testing/popover-harness';
import { PopoverTestHost } from '../popover/testing/popover-test-host';

describe('PopoverTrigger', (): void => {
  let fixture: ComponentFixture<PopoverTestHost>;
  let trigger: HTMLElement | null;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(PopoverTestHost);
    await fixture.whenStable();
    trigger = hostElement(fixture).querySelector('.pebble-popover-trigger');
  });

  it('announces that it opens a dialog', (): void => {
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.hasAttribute('aria-controls')).toBe(false);
  });

  it('controls the open panel', async (): Promise<void> => {
    const popover: PopoverHarness = await TestbedHarnessEnvironment.loader(fixture).getHarness(PopoverHarness);
    await popover.toggle();
    const panelId: string | null | undefined = trigger?.getAttribute('aria-controls');
    expect(document.getElementById(panelId ?? '')?.getAttribute('role')).toBe('dialog');
  });
});
