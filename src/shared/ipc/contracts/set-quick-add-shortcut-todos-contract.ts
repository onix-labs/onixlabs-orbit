import type { QuickAddShortcutState } from '../../todos/quick-add-shortcut-state';
import { quickAddShortcutStateSchema } from '../../todos/quick-add-shortcut-state-schema';
import type { SetQuickAddShortcutRequest } from '../../todos/set-quick-add-shortcut-request';
import { setQuickAddShortcutRequestSchema } from '../../todos/set-quick-add-shortcut-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes, or turns off (`''`), the shortcut that opens quick add over any app. Answers whether it
 * works: another app may have it already.
 */
export const setQuickAddShortcutTodosContract: InvokeContract<SetQuickAddShortcutRequest, QuickAddShortcutState> = {
  channel: IpcChannel.TodosSetQuickAddShortcut,
  request: setQuickAddShortcutRequestSchema,
  response: quickAddShortcutStateSchema,
};
