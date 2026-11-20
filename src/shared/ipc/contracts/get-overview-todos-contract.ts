import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { TodosOverview } from '../../todos/todos-overview';
import { todosOverviewSchema } from '../../todos/todos-overview-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the sidebar: every list with its open count, the smart lists’ counts and the tags in use.
 */
export const getOverviewTodosContract: InvokeContract<EmptyRequest, TodosOverview> = {
  channel: IpcChannel.TodosGetOverview,
  request: emptyRequestSchema,
  response: todosOverviewSchema,
};
