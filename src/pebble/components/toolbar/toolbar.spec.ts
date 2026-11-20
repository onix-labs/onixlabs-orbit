import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ToolbarHarness } from './testing/toolbar-harness';
import { ToolbarTestHost } from './testing/toolbar-test-host';

describe('Toolbar', (): void => {
  let fixture: ComponentFixture<ToolbarTestHost>;
  let toolbar: ToolbarHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ToolbarTestHost);
    toolbar = await TestbedHarnessEnvironment.loader(fixture).getHarness(ToolbarHarness);
  });

  it('is a labelled toolbar', async (): Promise<void> => {
    expect(await toolbar.getLabel()).toBe('Message');
    expect(await toolbar.getButtonLabels()).toEqual(['Reply', 'Forward', 'Delete']);
  });

  it('moves between available controls with the arrow keys', async (): Promise<void> => {
    await toolbar.focusButton(0);
    await toolbar.press(0, TestKey.RIGHT_ARROW);
    expect(await toolbar.getFocusedLabel()).toBe('Delete');
    await toolbar.press(2, TestKey.RIGHT_ARROW);
    expect(await toolbar.getFocusedLabel()).toBe('Reply');
    await toolbar.press(0, TestKey.LEFT_ARROW);
    expect(await toolbar.getFocusedLabel()).toBe('Delete');
  });
});
