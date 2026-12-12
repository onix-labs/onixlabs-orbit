import type { QuickAddShortcutState } from '../../todos/quick-add-shortcut-state';
import { quickAddShortcutStateSchema } from '../../todos/quick-add-shortcut-state-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the shortcut that opens quick add over any app, and whether it works now.
 */
export const getQuickAddShortcutTodosContract: InvokeContract<EmptyRequest, QuickAddShortcutState> = {
  channel: IpcChannel.TodosGetQuickAddShortcut,
  request: emptyRequestSchema,
  response: quickAddShortcutStateSchema,
};
