import { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';
import type { Attachment } from '@shared/notes/attachment';
import { noteLimits } from '@shared/notes/note-limits';
import { defaultTodoReminderSettings } from '@shared/todos/default-todo-reminder-settings';
import type { Todo } from '@shared/todos/todo';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcListener } from '../../ipc/ipc-listener';
import { IpcMainPort } from '../../ipc/ipc-main-port';
import { IpcRegistry } from '../../ipc/ipc-registry';
import type { PageMessageListener } from '../../ipc/page-message-listener';
import type { PageQuestionListener } from '../../ipc/page-question-listener';
import { TrustedSenderPolicy } from '../../ipc/trusted-sender-policy';
import { SharedAttachments } from '../../files/shared-attachments';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import { NotesTestBed } from '../../notes/testing/notes-test-bed';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { FakeClock } from '../testing/fake-clock';
import { TodoSyncProviders } from '../sync/todo-sync-providers';
import { TodoService } from '../todo-service';
import { TodoStore } from '../todo-store';
import { TodoAttachmentHandlers } from './todo-attachment-handlers';
import { TodoAttachmentStore } from './todo-attachment-store';
import { TodoAttachments } from './todo-attachments';

const appWindow: IpcInvocation = { senderId: 7, senderUrl: 'app://orbit/', isTopFrame: true };

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // To-dos listen to no web pages.
  }

  public answer(_channel: PageChannel, _listener: PageQuestionListener): void {
    // To-dos answer no web pages.
  }

  public async invoke(channel: IpcChannel, payload: unknown): Promise<unknown> {
    const listener: IpcListener | undefined = this.listeners.get(channel);
    if (listener === undefined) {
      throw new Error(`Nothing handles ${channel}.`);
    }
    return listener(appWindow, payload);
  }
}

/** The notes' store, recording what reaches it. */
class RecordingAttachments extends SharedAttachments {
  public readonly opened: Array<AttachmentId> = [];
  public readonly savedFor: Array<number> = [];

  public constructor(private readonly bed: NotesTestBed) {
    super();
  }

  public async choose(_senderId: number): Promise<ReadonlyArray<Attachment>> {
    return Promise.resolve([]);
  }

  public async addBytes(fileName: string, bytes: Uint8Array): Promise<Attachment> {
    return this.bed.attachments.addBytes(fileName, bytes);
  }

  public async open(id: AttachmentId, _isConfirmed: boolean): Promise<OpenNoteAttachmentResult> {
    this.opened.push(id);
    return Promise.resolve({ isOpened: true });
  }

  public async saveAs(_id: AttachmentId, _suggestedName: string, senderId: number): Promise<boolean> {
    this.savedFor.push(senderId);
    return Promise.resolve(true);
  }

  public async removeUnused(): Promise<number> {
    return this.bed.attachments.removeUnused();
  }
}

describe('TodoAttachmentHandlers', (): void => {
  let bed: NotesTestBed;
  let port: MemoryIpcMainPort;
  let files: RecordingAttachments;
  let todo: Todo;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    port = new MemoryIpcMainPort();
    files = new RecordingAttachments(bed);
    const clock: FakeClock = new FakeClock(new Date('2026-11-20T10:00:00.000Z'));
    const store: TodoStore = new TodoStore(bed.database);
    const service: TodoService = new TodoService(
      store,
      clock,
      new TodoSyncProviders([]),
      (): void => undefined,
      (): TodoReminderSettings => defaultTodoReminderSettings,
    );
    new TodoAttachmentHandlers(
      new TodoAttachments(
        new TodoAttachmentStore(bed.database),
        store,
        (): SharedAttachments => files,
        clock,
        (): void => undefined,
        (): void => undefined,
      ),
    ).register(new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger()));
    const list: TodoList = await service.createList({ name: 'Errands' });
    todo = await service.createTodo(list.id, { title: 'Pay the builder' });
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('attaches dropped bytes, but no more than a note’s attachment may hold', async (): Promise<void> => {
    await expect(
      port.invoke(IpcChannel.TodosAddAttachment, { todoId: todo.id, fileName: 'a.txt', bytes: new Uint8Array([104]) }),
    ).resolves.toMatchObject({ ok: true, value: [{ fileName: 'a.txt', size: 1 }] });
    await expect(
      port.invoke(IpcChannel.TodosAddAttachment, {
        todoId: todo.id,
        fileName: 'b.bin',
        bytes: new Uint8Array(noteLimits.attachmentBytes + 1),
      }),
    ).resolves.toMatchObject({ ok: false });
  });

  it('refuses a path, or an id that is not a file’s, from a window', async (): Promise<void> => {
    await expect(
      port.invoke(IpcChannel.TodosAddAttachment, { todoId: todo.id, fileName: 'x', path: '/etc/passwd' }),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      port.invoke(IpcChannel.TodosOpenAttachment, {
        todoId: todo.id,
        attachmentId: '../../../etc/passwd',
        isConfirmed: true,
      }),
    ).resolves.toMatchObject({ ok: false });
    expect(files.opened).toEqual([]);
  });

  it('opens and saves over the window that asked', async (): Promise<void> => {
    const added: unknown = await port.invoke(IpcChannel.TodosAddAttachment, {
      todoId: todo.id,
      fileName: 'a.txt',
      bytes: new Uint8Array([104]),
    });
    const id: string = /[0-9a-f]{64}\.txt/.exec(JSON.stringify(added))?.[0] ?? '';

    await expect(
      port.invoke(IpcChannel.TodosOpenAttachment, { todoId: todo.id, attachmentId: id, isConfirmed: false }),
    ).resolves.toEqual({ ok: true, value: { isOpened: true } });
    await expect(port.invoke(IpcChannel.TodosSaveAttachmentAs, { todoId: todo.id, attachmentId: id })).resolves.toEqual(
      { ok: true, value: true },
    );

    expect(files.opened).toEqual([id]);
    expect(files.savedFor).toEqual([7]);
  });
});
