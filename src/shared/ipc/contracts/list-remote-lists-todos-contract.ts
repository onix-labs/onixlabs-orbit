import * as z from 'zod';

import type { ListRemoteListsRequest } from '../../todos/list-remote-lists-request';
import { listRemoteListsRequestSchema } from '../../todos/list-remote-lists-request-schema';
import type { RemoteTodoList } from '../../todos/remote-todo-list';
import { remoteTodoListSchema } from '../../todos/remote-todo-list-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the lists a service has, to link to or import.
 */
export const listRemoteListsTodosContract: InvokeContract<ListRemoteListsRequest, ReadonlyArray<RemoteTodoList>> = {
  channel: IpcChannel.TodosListRemoteLists,
  request: listRemoteListsRequestSchema,
  response: z.array(remoteTodoListSchema),
};
