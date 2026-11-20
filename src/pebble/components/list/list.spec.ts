import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import type { ListItemHarness } from '../list-item/testing/list-item-harness';
import { ListHarness } from './testing/list-harness';
import { ListTestHost } from './testing/list-test-host';

describe('List', (): void => {
  let fixture: ComponentFixture<ListTestHost>;
  let list: ListHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ListTestHost);
    list = await TestbedHarnessEnvironment.loader(fixture).getHarness(ListHarness);
  });

  it('is a labelled list of its rows', async (): Promise<void> => {
    expect(await list.getLabel()).toBe('Inbox');
    const texts: Array<string> = await Promise.all(
      (await list.getItems()).map(async (item: ListItemHarness): Promise<string> => item.getText()),
    );
    expect(texts).toEqual(['Welcome', 'Invoice', 'Lunch?']);
    expect(await (await list.getItem(0)).getTrailingText()).toBe('09:00');
  });

  it('keeps one row in the Tab order', async (): Promise<void> => {
    const tabbable: Array<boolean> = await Promise.all(
      (await list.getItems()).map(async (item: ListItemHarness): Promise<boolean> => item.isTabbable()),
    );
    expect(tabbable).toEqual([true, false, false]);
  });

  it('emits activated for the row the user clicks', async (): Promise<void> => {
    await (await list.getItem(2)).click();
    expect(fixture.componentInstance.opened()).toBe('Lunch?');
    expect(await (await list.getItem(2)).isSelected()).toBe(true);
  });

  it('moves between rows with the arrow keys, skipping unavailable ones', async (): Promise<void> => {
    const first: ListItemHarness = await list.getItem(0);
    await first.focus();
    await first.press(TestKey.DOWN_ARROW);
    expect(await (await list.getItem(2)).isFocused()).toBe(true);
    expect(await (await list.getItem(2)).isTabbable()).toBe(true);
    await (await list.getItem(2)).press(TestKey.HOME);
    expect(await first.isFocused()).toBe(true);
  });
});
