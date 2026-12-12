import { defaultQuickAddShortcut } from '@shared/todos/default-quick-add-shortcut';
import { beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { TodoTestBed } from '../testing/todo-test-bed';
import { TodoSettingsStore } from '../todo-settings-store';
import { GlobalShortcuts } from './global-shortcuts';
import { QuickAddShortcut } from './quick-add-shortcut';
import { QuickAddWindow } from './quick-add-window';

class FakeShortcuts extends GlobalShortcuts {
  public readonly registered: Map<string, () => void> = new Map<string, () => void>();
  public readonly taken: Set<string> = new Set<string>();

  public register(accelerator: string, run: () => void): boolean {
    if (this.taken.has(accelerator)) {
      return false;
    }
    this.registered.set(accelerator, run);
    return true;
  }

  public unregister(accelerator: string): void {
    this.registered.delete(accelerator);
  }
}

class FakeWindow extends QuickAddWindow {
  public shown: number = 0;

  public show(): void {
    this.shown += 1;
  }

  public close(): void {
    this.shown = 0;
  }
}

describe('QuickAddShortcut', (): void => {
  let bed: TodoTestBed;
  let settings: TodoSettingsStore;
  let shortcuts: FakeShortcuts;
  let window: FakeWindow;

  async function started(): Promise<QuickAddShortcut> {
    settings = new TodoSettingsStore(bed.database);
    await settings.load();
    const shortcut: QuickAddShortcut = new QuickAddShortcut(
      settings,
      shortcuts,
      window,
      'darwin',
      createSilentLogger(),
    );
    shortcut.start();
    return shortcut;
  }

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    shortcuts = new FakeShortcuts();
    window = new FakeWindow();
  });

  it('opens quick add on ⌃⌥Space until another is chosen', async (): Promise<void> => {
    const shortcut: QuickAddShortcut = await started();

    shortcuts.registered.get(defaultQuickAddShortcut)?.();

    expect(window.shown).toBe(1);
    expect(shortcut.state()).toEqual({ shortcut: defaultQuickAddShortcut, isActive: true });
  });

  it('moves to the shortcut chosen, keeps it across a restart, and lets go of the old one', async (): Promise<void> => {
    const shortcut: QuickAddShortcut = await started();

    await expect(shortcut.set('Cmd+Shift+Y')).resolves.toEqual({ shortcut: 'Cmd+Shift+Y', isActive: true });
    expect([...shortcuts.registered.keys()]).toEqual(['Cmd+Shift+Y']);

    shortcut.stop();
    expect(shortcuts.registered.size).toBe(0);
    const again: QuickAddShortcut = await started();
    expect(again.state()).toEqual({ shortcut: 'Cmd+Shift+Y', isActive: true });
  });

  it('turns off, and stays off', async (): Promise<void> => {
    const shortcut: QuickAddShortcut = await started();

    await expect(shortcut.set('')).resolves.toEqual({ shortcut: '', isActive: false });
    expect(shortcuts.registered.size).toBe(0);
    shortcut.stop();
    expect((await started()).state()).toEqual({ shortcut: '', isActive: false });
  });

  it('says so when another app has the shortcut', async (): Promise<void> => {
    shortcuts.taken.add('Ctrl+Alt+K');
    const shortcut: QuickAddShortcut = await started();

    await expect(shortcut.set('Ctrl+Alt+K')).resolves.toEqual({ shortcut: 'Ctrl+Alt+K', isActive: false });
  });

  it('refuses a shortcut that would take over typing', async (): Promise<void> => {
    const shortcut: QuickAddShortcut = await started();

    await expect(shortcut.set('Shift+A')).resolves.toEqual({ shortcut: defaultQuickAddShortcut, isActive: true });
    await expect(shortcut.set('A; rm -rf /')).resolves.toMatchObject({ shortcut: defaultQuickAddShortcut });
    expect(shortcut.state().shortcut).toBe(defaultQuickAddShortcut);
  });
});
