import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { MenuHarness } from '../menu/testing/menu-harness';
import { MenuTestHost } from '../menu/testing/menu-test-host';

describe('MenuItem', (): void => {
  let fixture: ComponentFixture<MenuTestHost>;
  let menu: MenuHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MenuTestHost);
    menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(MenuHarness);
    await menu.open();
  });

  it('is a menu item', (): void => {
    const items: NodeListOf<Element> = document.querySelectorAll('[pebble-menu-item]');
    expect(Array.from(items).every((item: Element): boolean => item.getAttribute('role') === 'menuitem')).toBe(true);
  });

  it('shows its shortcut and icon', (): void => {
    const remove: Element | undefined = Array.from(document.querySelectorAll('[pebble-menu-item]')).at(-1);
    expect(remove?.querySelector('pebble-kbd')?.textContent.trim()).toBe('⌫');
    expect(remove?.querySelector('.ph-trash')).not.toBeNull();
    expect(remove?.hasAttribute('data-destructive')).toBe(true);
  });
});
