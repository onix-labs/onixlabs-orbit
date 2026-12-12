import { closeQuickAddTodosContract } from '@shared/ipc/contracts/close-quick-add-todos-contract';
import { getQuickAddShortcutTodosContract } from '@shared/ipc/contracts/get-quick-add-shortcut-todos-contract';
import { setQuickAddShortcutTodosContract } from '@shared/ipc/contracts/set-quick-add-shortcut-todos-contract';
import { showQuickAddTodosContract } from '@shared/ipc/contracts/show-quick-add-todos-contract';
import type { QuickAddShortcutState } from '@shared/todos/quick-add-shortcut-state';
import type { SetQuickAddShortcutRequest } from '@shared/todos/set-quick-add-shortcut-request';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { QuickAddShortcut } from './quick-add-shortcut';
import type { QuickAddWindow } from './quick-add-window';

/**
 * Answers the quick-add window's requests (open, close) and Settings › To-dos' shortcut.
 */
export class QuickAddHandlers {
  public constructor(
    private readonly window: QuickAddWindow,
    private readonly shortcut: QuickAddShortcut,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(showQuickAddTodosContract, async (): Promise<boolean> => {
      this.window.show();
      return Promise.resolve(true);
    });
    registry.handle(closeQuickAddTodosContract, async (): Promise<boolean> => {
      this.window.close();
      return Promise.resolve(true);
    });
    registry.handle(getQuickAddShortcutTodosContract, async (): Promise<QuickAddShortcutState> =>
      Promise.resolve(this.shortcut.state()),
    );
    registry.handle(
      setQuickAddShortcutTodosContract,
      async (request: SetQuickAddShortcutRequest): Promise<QuickAddShortcutState> =>
        this.shortcut.set(request.shortcut),
    );
  }
}
