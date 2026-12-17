import { addAttachmentTodosContract } from '@shared/ipc/contracts/add-attachment-todos-contract';
import { chooseAttachmentsTodosContract } from '@shared/ipc/contracts/choose-attachments-todos-contract';
import { listAttachmentsTodosContract } from '@shared/ipc/contracts/list-attachments-todos-contract';
import { openAttachmentTodosContract } from '@shared/ipc/contracts/open-attachment-todos-contract';
import { removeAttachmentTodosContract } from '@shared/ipc/contracts/remove-attachment-todos-contract';
import { saveAttachmentAsTodosContract } from '@shared/ipc/contracts/save-attachment-as-todos-contract';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import type { AddTodoAttachmentRequest } from '@shared/todos/add-todo-attachment-request';
import type { OpenTodoAttachmentRequest } from '@shared/todos/open-todo-attachment-request';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoAttachmentRequest } from '@shared/todos/todo-attachment-request';
import type { TodoRequest } from '@shared/todos/todo-request';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { TodoAttachments } from './todo-attachments';

/**
 * Answers the windows' requests about to-dos' files. The file chooser and save dialog are shown
 * by the main process over the window that asked, so no path ever comes from a window.
 */
export class TodoAttachmentHandlers {
  public constructor(private readonly attachments: TodoAttachments) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      listAttachmentsTodosContract,
      async (request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>> => this.attachments.list(request.todoId),
    );
    registry.handle(
      chooseAttachmentsTodosContract,
      async (request: TodoRequest, sender: IpcInvocation): Promise<ReadonlyArray<TodoAttachment>> =>
        this.attachments.choose(request.todoId, sender.senderId),
    );
    registry.handle(
      addAttachmentTodosContract,
      async (request: AddTodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>> =>
        this.attachments.add(request.todoId, request.fileName, request.bytes),
    );
    registry.handle(
      removeAttachmentTodosContract,
      async (request: TodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>> =>
        this.attachments.remove(request.todoId, request.attachmentId),
    );
    registry.handle(
      openAttachmentTodosContract,
      async (request: OpenTodoAttachmentRequest): Promise<OpenNoteAttachmentResult> =>
        this.attachments.open(request.todoId, request.attachmentId, request.isConfirmed),
    );
    registry.handle(
      saveAttachmentAsTodosContract,
      async (request: TodoAttachmentRequest, sender: IpcInvocation): Promise<boolean> =>
        this.attachments.saveAs(request.todoId, request.attachmentId, sender.senderId),
    );
  }
}
