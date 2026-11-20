import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { MenuHarness } from './testing/menu-harness';
import { MenuTestHost } from './testing/menu-test-host';

describe('Menu', (): void => {
  let fixture: ComponentFixture<MenuTestHost>;
  let menu: MenuHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MenuTestHost);
    menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(MenuHarness);
  });

  it('opens from its trigger as a menu of items', async (): Promise<void> => {
    expect(await menu.isOpen()).toBe(false);
    await menu.open();
    expect(await menu.isOpen()).toBe(true);
    expect(await menu.getItemLabels()).toEqual(['Archive', 'Mark as unread', 'Delete']);
    expect(await menu.getHeaders()).toEqual(['Message']);
  });

  it('runs the item the user picks and closes', async (): Promise<void> => {
    await menu.open();
    await menu.clickItem('Delete');
    expect(fixture.componentInstance.picked()).toEqual(['delete']);
    expect(await menu.isOpen()).toBe(false);
  });

  it('does not run an unavailable item', async (): Promise<void> => {
    await menu.open();
    expect(await menu.isItemDisabled('Mark as unread')).toBe(true);
    await menu.clickItem('Mark as unread');
    expect(fixture.componentInstance.picked()).toEqual([]);
  });

  it('moves between items with the arrow keys, wrapping at the end', async (): Promise<void> => {
    await menu.openWithKeyboard();
    expect(await menu.getFocusedItemLabel()).toBe('Archive');
    await menu.pressOnItem('Archive', TestKey.DOWN_ARROW);
    expect(await menu.getFocusedItemLabel()).toBe('Mark as unread');
    await menu.pressOnItem('Mark as unread', TestKey.END);
    expect(await menu.getFocusedItemLabel()).toBe('Delete');
    await menu.pressOnItem('Delete', TestKey.DOWN_ARROW);
    expect(await menu.getFocusedItemLabel()).toBe('Archive');
  });

  it('closes on Escape', async (): Promise<void> => {
    await menu.open();
    await menu.pressOnItem('Archive', TestKey.ESCAPE);
    expect(await menu.isOpen()).toBe(false);
  });
});
