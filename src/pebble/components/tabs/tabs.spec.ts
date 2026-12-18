import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';
import { Orientation } from '../../core/orientation';

import { TabsHarness } from './testing/tabs-harness';
import { TabsTestHost } from './testing/tabs-test-host';

describe('Tabs', (): void => {
  let fixture: ComponentFixture<TabsTestHost>;
  let tabs: TabsHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TabsTestHost);
    tabs = await TestbedHarnessEnvironment.loader(fixture).getHarness(TabsHarness);
  });

  it('is a labelled tab list that shows the first tab by default', async (): Promise<void> => {
    expect(hostElement(fixture).querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Account settings');
    expect(await tabs.getTabLabels()).toEqual(['General', 'Sync', 'Danger zone']);
    expect(await tabs.getSelectedLabel()).toBe('General');
    expect(await tabs.getVisiblePanelText()).toBe('General settings');
  });

  it('shows the tab the user clicks and reports its value', async (): Promise<void> => {
    await tabs.select('Sync');
    expect(await tabs.getVisiblePanelText()).toBe('Sync settings');
    expect(fixture.componentInstance.section()).toBe('sync');
  });

  it('moves with the arrow keys, wrapping and skipping unavailable tabs', async (): Promise<void> => {
    await tabs.press('General', TestKey.RIGHT_ARROW);
    expect(await tabs.getSelectedLabel()).toBe('Sync');
    expect(await tabs.getFocusedLabel()).toBe('Sync');
    await tabs.press('Sync', TestKey.RIGHT_ARROW);
    expect(await tabs.getSelectedLabel()).toBe('General');
    await tabs.press('General', TestKey.END);
    expect(await tabs.getSelectedLabel()).toBe('Sync');
  });

  it('runs down the side when vertical, moving with the up and down arrows', async (): Promise<void> => {
    fixture.componentInstance.orientation.set(Orientation.Vertical);
    await fixture.whenStable();
    const list: Element | null = hostElement(fixture).querySelector('[role="tablist"]');
    expect(list?.getAttribute('aria-orientation')).toBe('vertical');
    // The heading sits above the tabs, in their column.
    expect(list?.previousElementSibling?.textContent).toBe('Account');
    await tabs.press('General', TestKey.DOWN_ARROW);
    expect(await tabs.getSelectedLabel()).toBe('Sync');
    await tabs.press('Sync', TestKey.UP_ARROW);
    expect(await tabs.getSelectedLabel()).toBe('General');
    await tabs.press('General', TestKey.RIGHT_ARROW);
    expect(await tabs.getSelectedLabel()).toBe('General');
  });

  it('links each tab to its panel', (): void => {
    const tab: Element | null = hostElement(fixture).querySelector('[role="tab"]');
    const panelId: string | null | undefined = tab?.getAttribute('aria-controls');
    expect(
      hostElement(fixture)
        .querySelector(`#${panelId ?? 'none'}`)
        ?.getAttribute('aria-labelledby'),
    ).toBe(tab?.id);
  });
});
