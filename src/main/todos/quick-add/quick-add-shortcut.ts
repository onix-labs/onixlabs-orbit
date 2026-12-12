import { isUsableAccelerator } from '@shared/menus/accelerator';
import type { QuickAddShortcutState } from '@shared/todos/quick-add-shortcut-state';

import type { AppLogger } from '../../logging/app-logger';
import type { TodoSettingsStore } from '../todo-settings-store';
import type { GlobalShortcuts } from './global-shortcuts';
import type { QuickAddWindow } from './quick-add-window';

/**
 * The shortcut, set in Settings › To-dos, that opens the quick-add window over any app. Only one
 * that holds ⌘, ⌃ or ⌥ (or Ctrl or Alt) can be set, so typing elsewhere is never taken over; one
 * another app already has stays set but doesn't work, and Settings says so.
 */
export class QuickAddShortcut {
  private registered: string | undefined = undefined;

  public constructor(
    private readonly settings: TodoSettingsStore,
    private readonly shortcuts: GlobalShortcuts,
    private readonly window: QuickAddWindow,
    private readonly platform: string,
    private readonly logger: AppLogger,
  ) {}

  public start(): void {
    this.apply(this.settings.quickAddShortcut);
  }

  public stop(): void {
    if (this.registered !== undefined) {
      this.shortcuts.unregister(this.registered);
      this.registered = undefined;
    }
  }

  public state(): QuickAddShortcutState {
    return { shortcut: this.settings.quickAddShortcut, isActive: this.registered !== undefined };
  }

  /**
   * @param shortcut The new shortcut, or `''` to turn it off.
   * @returns Returns the shortcut as it now is, and whether it works.
   */
  public async set(shortcut: string): Promise<QuickAddShortcutState> {
    if (shortcut !== '' && !isUsableAccelerator(shortcut, this.platform)) {
      return this.state();
    }
    await this.settings.saveQuickAddShortcut(shortcut);
    this.apply(shortcut);
    return this.state();
  }

  private apply(shortcut: string): void {
    this.stop();
    if (shortcut === '' || !isUsableAccelerator(shortcut, this.platform)) {
      return;
    }
    const isRegistered: boolean = this.shortcuts.register(shortcut, (): void => {
      this.window.show();
    });
    if (isRegistered) {
      this.registered = shortcut;
    } else {
      this.logger.warn('todos', `The quick-add shortcut ${shortcut} is taken by another app.`);
    }
  }
}
