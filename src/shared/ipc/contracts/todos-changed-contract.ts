import type { TodosChanged } from '../../todos/todos-changed';
import { todosChangedSchema } from '../../todos/todos-changed-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that to-dos or lists changed (an agent, a sync or a reminder changed them),
 * so they reload.
 */
export const todosChangedContract: EventContract<TodosChanged> = {
  channel: IpcChannel.TodosChanged,
  payload: todosChangedSchema,
};
