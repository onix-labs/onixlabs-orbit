import * as z from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { TodoLinkServiceInfo } from '../../todos/todo-link-service-info';
import { todoLinkServiceInfoSchema } from '../../todos/todo-link-service-info-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the services a list can be linked to, and whether each can be used now.
 */
export const getLinkServicesTodosContract: InvokeContract<EmptyRequest, ReadonlyArray<TodoLinkServiceInfo>> = {
  channel: IpcChannel.TodosGetLinkServices,
  request: emptyRequestSchema,
  response: z.array(todoLinkServiceInfoSchema),
};
