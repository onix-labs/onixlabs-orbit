import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ShortcutSettings } from './shortcut-settings';

describe('ShortcutSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<ShortcutSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.shortcuts = [
      { id: 'new-tab', label: 'New Tab', menu: 'File', accelerator: 'Cmd+T', defaultAccelerator: 'Cmd+T' },
      { id: 'reload', label: 'Reload', menu: 'View', accelerator: 'Cmd+R', defaultAccelerator: 'Cmd+R' },
    ];
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(ShortcutSettings);
    await settle();
  });

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  function row(id: string): HTMLElement | undefined {
    return queryByTestId(fixture, `shortcut-${id}`);
  }

  async function press(code: string, key: string): Promise<void> {
    document.dispatchEvent(new KeyboardEvent('keydown', { code, key, metaKey: true, altKey: true }));
    await settle();
  }

  it('lists the commands with their shortcuts', (): void => {
    expect(row('new-tab')?.textContent).toContain('New Tab');
    expect(row('new-tab')?.querySelector('[data-testid="shortcut-keys"]')?.textContent.trim()).toBe('⌘T');
  });

  it('takes new keys for a command, with the menu’s shortcuts waiting meanwhile', async (): Promise<void> => {
    row('reload')?.querySelector<HTMLButtonElement>('[data-testid="shortcut-change"]')?.click();
    await settle();
    expect(bridge.browser.isShortcutsPaused).toBe(true);
    await press('KeyJ', 'j');
    expect(bridge.browser.isShortcutsPaused).toBe(false);
    expect(bridge.browser.shortcuts[1]?.accelerator).toBe('Alt+Cmd+J');
  });

  it('refuses a clash, saying with what, and puts a default back', async (): Promise<void> => {
    bridge.browser.shortcuts = [
      { id: 'new-tab', label: 'New Tab', menu: 'File', accelerator: 'Alt+Cmd+J', defaultAccelerator: 'Cmd+T' },
      { id: 'reload', label: 'Reload', menu: 'View', accelerator: 'Cmd+R', defaultAccelerator: 'Cmd+R' },
    ];
    fixture = TestBed.createComponent(ShortcutSettings);
    await settle();
    row('reload')?.querySelector<HTMLButtonElement>('[data-testid="shortcut-change"]')?.click();
    await settle();
    await press('KeyJ', 'j');
    expect(queryByTestId(fixture, 'shortcut-problem')?.textContent).toContain('already New Tab');
    row('new-tab')?.querySelector<HTMLButtonElement>('[data-testid="shortcut-restore"]')?.click();
    await settle();
    expect(bridge.browser.shortcuts[0]?.accelerator).toBe('Cmd+T');
  });
});
