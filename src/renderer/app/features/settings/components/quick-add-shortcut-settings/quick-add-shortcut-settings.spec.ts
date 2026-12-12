import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { defaultQuickAddShortcut } from '@shared/todos/default-quick-add-shortcut';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { QuickAddShortcutSettings } from './quick-add-shortcut-settings';

describe('QuickAddShortcutSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<QuickAddShortcutSettings>;

  function press(init: KeyboardEventInit): void {
    document.dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true }));
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(QuickAddShortcutSettings);
    await fixture.whenStable();
  });

  it('shows the shortcut, and takes new keys after Change', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'quick-add-shortcut-keys')?.textContent).toContain('⌃⌥Space');

    queryByTestId(fixture, 'quick-add-shortcut-change')?.click();
    await fixture.whenStable();
    press({ key: 'y', code: 'KeyY', metaKey: true, shiftKey: true });
    await fixture.whenStable();

    expect((await bridge.todos.getQuickAddShortcut()).shortcut).toBe('Shift+Cmd+Y');
    expect(queryByTestId(fixture, 'quick-add-shortcut-keys')?.textContent).toContain('⇧⌘Y');
  });

  it('refuses keys that would take over typing', async (): Promise<void> => {
    queryByTestId(fixture, 'quick-add-shortcut-change')?.click();
    await fixture.whenStable();
    press({ key: 'a', code: 'KeyA', shiftKey: true });
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'quick-add-shortcut-problem')?.textContent).toContain('⌘, ⌃ or ⌥');
    expect((await bridge.todos.getQuickAddShortcut()).shortcut).toBe(defaultQuickAddShortcut);
  });

  it('turns off and back to the default', async (): Promise<void> => {
    queryByTestId(fixture, 'quick-add-shortcut-off')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'quick-add-shortcut-keys')?.textContent).toContain('Off');

    queryByTestId(fixture, 'quick-add-shortcut-default')?.click();
    await fixture.whenStable();
    expect((await bridge.todos.getQuickAddShortcut()).shortcut).toBe(defaultQuickAddShortcut);
  });
});
