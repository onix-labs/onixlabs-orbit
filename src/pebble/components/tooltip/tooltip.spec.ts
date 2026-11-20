import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { TooltipHarness } from './testing/tooltip-harness';
import { TooltipTestHost } from './testing/tooltip-test-host';

describe('Tooltip', (): void => {
  let fixture: ComponentFixture<TooltipTestHost>;
  let tooltip: TooltipHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TooltipTestHost);
    tooltip = await TestbedHarnessEnvironment.loader(fixture).getHarness(TooltipHarness);
  });

  it('describes its trigger for screen readers', async (): Promise<void> => {
    const describedBy: string | null = await tooltip.getDescribedBy();
    expect(describedBy).not.toBeNull();
    expect(document.getElementById(describedBy ?? '')?.textContent).toBe('Move to the archive (E)');
  });

  it('shows on focus and hides when focus leaves', async (): Promise<void> => {
    expect(await tooltip.isShown()).toBe(false);
    await tooltip.show();
    expect(await tooltip.getText()).toBe('Move to the archive (E)');
    await tooltip.hide();
    expect(await tooltip.isShown()).toBe(false);
  });
});
