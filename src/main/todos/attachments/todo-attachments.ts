import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import type { Todo } from '@shared/todos/todo';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoId } from '@shared/todos/todo-id';

import type { SharedAttachments } from '../../files/shared-attachments';
import type { Clock } from '../clock/clock';
import { TodoNotFoundError } from '../todo-not-found-error';
import type { TodoStore } from '../todo-store';
import { TodoAttachmentNotFoundError } from './todo-attachment-not-found-error';
import type { TodoAttachmentStore } from './todo-attachment-store';

/**
 * Files on to-dos: attached from the file chooser or a drop, opened (a copy, marked as downloaded,
 * in its default app, after the same risk check as notes' and mail's files), saved elsewhere, and
 * taken off. The files live in the store notes use, so one clean-up and one backup cover both
 * parts. They stay in Orbit: a linked list's sync never sees them. Only a file attached to the
 * to-do named can be opened or saved through it.
 */
export class TodoAttachments {
  private tidying: Promise<void> = Promise.resolve();

  /**
   * @param links Which files each to-do has.
   * @param todos The to-dos.
   * @param files The shared store, read when needed (the notes part provides it).
   * @param clock The time.
   * @param changed Told after a to-do's files change, so windows refresh.
   * @param tidyFailed Told when deleting unused files fails; they are tried again next time.
   */
  public constructor(
    private readonly links: TodoAttachmentStore,
    private readonly todos: TodoStore,
    private readonly files: () => SharedAttachments,
    private readonly clock: Clock,
    private readonly changed: () => void,
    private readonly tidyFailed: (error: unknown) => void,
  ) {}

  public async list(todoId: TodoId): Promise<ReadonlyArray<TodoAttachment>> {
    await this.requireTodo(todoId);
    return this.links.list(todoId);
  }

  /** Shows the file chooser over the window that asked and attaches what the user picks. */
  public async choose(todoId: TodoId, senderId: number): Promise<ReadonlyArray<TodoAttachment>> {
    await this.requireTodo(todoId);
    const kept: ReadonlyArray<Attachment> = await this.files().choose(senderId);
    return this.attach(todoId, kept);
  }

  /** Attaches a dropped file, from the bytes the window read. */
  public async add(todoId: TodoId, fileName: string, bytes: Uint8Array): Promise<ReadonlyArray<TodoAttachment>> {
    await this.requireTodo(todoId);
    const kept: Attachment = await this.files().addBytes(fileName, bytes);
    return this.attach(todoId, [{ ...kept, fileName }]);
  }

  /** Takes a file off a to-do; the file goes once nothing else refers to it. */
  public async remove(todoId: TodoId, attachmentId: AttachmentId): Promise<ReadonlyArray<TodoAttachment>> {
    await this.require(todoId, attachmentId);
    await this.links.remove(todoId, attachmentId);
    this.changed();
    await this.tidy();
    return this.links.list(todoId);
  }

  public async open(
    todoId: TodoId,
    attachmentId: AttachmentId,
    isConfirmed: boolean,
  ): Promise<OpenNoteAttachmentResult> {
    await this.require(todoId, attachmentId);
    return this.files().open(attachmentId, isConfirmed);
  }

  /** @returns Returns `false` when the user cancels the save dialog. */
  public async saveAs(todoId: TodoId, attachmentId: AttachmentId, senderId: number): Promise<boolean> {
    const attachment: TodoAttachment = await this.require(todoId, attachmentId);
    return this.files().saveAs(attachmentId, attachment.fileName, senderId);
  }

  /**
   * Deletes the files nothing refers to any more, one clean-up at a time. A failure is reported,
   * never thrown: the files stay and the next clean-up tries again.
   */
  public async tidy(): Promise<void> {
    const run: Promise<void> = this.tidying.then(async (): Promise<void> => {
      try {
        await this.files().removeUnused();
      } catch (error: unknown) {
        this.tidyFailed(error);
      }
    });
    this.tidying = run;
    return run;
  }

  private async attach(todoId: TodoId, kept: ReadonlyArray<Attachment>): Promise<ReadonlyArray<TodoAttachment>> {
    const now: string = this.clock.now().toISOString();
    for (const attachment of kept) {
      await this.links.add(todoId, attachment, attachment.fileName, now);
    }
    if (kept.length > 0) {
      this.changed();
    }
    return this.links.list(todoId);
  }

  private async requireTodo(todoId: TodoId): Promise<Todo> {
    const todo: Todo | undefined = await this.todos.getTodo(todoId);
    if (todo === undefined) {
      throw new TodoNotFoundError(todoId);
    }
    return todo;
  }

  private async require(todoId: TodoId, attachmentId: AttachmentId): Promise<TodoAttachment> {
    const attachment: TodoAttachment | undefined = await this.links.get(todoId, attachmentId);
    if (attachment === undefined) {
      throw new TodoAttachmentNotFoundError(todoId, attachmentId);
    }
    return attachment;
  }
}
