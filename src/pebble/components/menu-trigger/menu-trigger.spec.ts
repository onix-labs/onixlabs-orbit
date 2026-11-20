import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { MenuHarness } from '../menu/testing/menu-harness';
import { MenuTestHost } from '../menu/testing/menu-test-host';

describe('MenuTrigger', (): void => {
  let fixture: ComponentFixture<MenuTestHost>;
  let trigger: HTMLElement | null;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MenuTestHost);
    await fixture.whenStable();
    trigger = hostElement(fixture).querySelector('.pebble-menu-trigger');
  });

  it('announces that it opens a menu', (): void => {
    expect(trigger?.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
  });

  it('returns focus to itself when the menu closes', async (): Promise<void> => {
    const menu: MenuHarness = await TestbedHarnessEnvironment.loader(fixture).getHarness(MenuHarness);
    await menu.open();
    await menu.clickItem('Archive');
    expect(document.activeElement).toBe(trigger);
  });
});
