import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';
import { SplitPane } from './split-pane';
import { SplitPaneHarness } from './testing/split-pane-harness';

describe('SplitPane', (): void => {
  let fixture: ComponentFixture<SplitPane>;
  let split: SplitPaneHarness;
  let seen: Array<ReadonlyArray<number>>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(SplitPane);
    seen = [];
    fixture.componentInstance.sizes.subscribe((sizes: ReadonlyArray<number>): void => {
      seen.push(sizes);
    });
    split = await TestbedHarnessEnvironment.harnessForFixture(fixture, SplitPaneHarness);
  });

  it('has one divider for two panes and two for three', async (): Promise<void> => {
    expect(await split.getSizes()).toEqual([280]);
    fixture.componentRef.setInput('sizes', [220, 360]);
    fixture.componentRef.setInput('resizeLabels', ['Resize folders', 'Resize message list']);
    expect(await split.getSizes()).toEqual([220, 360]);
    expect(await split.getSeparatorLabels()).toEqual(['Resize folders', 'Resize message list']);
  });

  it('resizes from the keyboard and reports the new sizes', async (): Promise<void> => {
    await split.press(0, TestKey.RIGHT_ARROW);
    expect(await split.getSizes()).toEqual([296]);
    await split.press(0, TestKey.LEFT_ARROW, true);
    expect(await split.getSizes()).toEqual([232]);
    expect(seen).toEqual([[296], [232]]);
  });

  it('puts a divider back where it started when double-clicked', async (): Promise<void> => {
    fixture.componentRef.setInput('defaultSizes', [256]);
    await split.press(0, TestKey.RIGHT_ARROW);
    const handle: Element | null = hostElement(fixture).querySelector('[role="separator"]');
    handle?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(await split.getSizes()).toEqual([256]);
  });

  it('keeps each pane within its limits', async (): Promise<void> => {
    await split.press(0, TestKey.HOME);
    expect(await split.getSizes()).toEqual([160]);
    await split.press(0, TestKey.LEFT_ARROW);
    expect(await split.getSizes()).toEqual([160]);
    await split.press(0, TestKey.END);
    expect(await split.getSizes()).toEqual([640]);
  });
});
