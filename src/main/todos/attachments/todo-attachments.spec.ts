import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Attachment } from '@shared/notes/attachment';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import { NoteState } from '@shared/notes/note-state';
import type { Note } from '@shared/notes/note';
import { noteLimits } from '@shared/notes/note-limits';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import { defaultTodoReminderSettings } from '@shared/todos/default-todo-reminder-settings';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AttachmentChooser } from '../../notes/attachments/attachment-chooser';
import { AttachmentOpener } from '../../notes/attachments/attachment-opener';
import { AttachmentSavePicker } from '../../notes/attachments/attachment-save-picker';
import { NoteSharedAttachments } from '../../notes/attachments/note-shared-attachments';
import { NotesTestBed } from '../../notes/testing/notes-test-bed';
import { FileQuarantine } from '../../security/file-quarantine';
import { RecordingAttachmentViewer } from '../../testing/recording-attachment-viewer';
import { RecordingFileOpener } from '../../testing/recording-file-opener';
import { FakeClock } from '../testing/fake-clock';
import { FakeSyncProvider } from '../testing/fake-sync-provider';
import { TodoSyncEngine } from '../sync/todo-sync-engine';
import { TodoSyncProviders } from '../sync/todo-sync-providers';
import { TodoNotFoundError } from '../todo-not-found-error';
import { TodoService } from '../todo-service';
import { TodoStore } from '../todo-store';
import { TodoAttachmentNotFoundError } from './todo-attachment-not-found-error';
import { TodoAttachmentStore } from './todo-attachment-store';
import { TodoAttachments } from './todo-attachments';

const tenMinutes: number = 10 * 60 * 1000;

class ChosenFiles extends AttachmentChooser {
  public paths: ReadonlyArray<string> = [];

  public async choose(_senderId: number): Promise<ReadonlyArray<string>> {
    return Promise.resolve(this.paths);
  }
}

class ChosenPlace extends AttachmentSavePicker {
  public path: string | undefined = undefined;
  public readonly suggested: Array<string> = [];

  public async pick(suggestedName: string, _senderId: number): Promise<string | undefined> {
    this.suggested.push(suggestedName);
    return Promise.resolve(this.path);
  }
}

class RecordingQuarantine extends FileQuarantine {
  public readonly marked: Array<string> = [];

  public async mark(path: string): Promise<void> {
    this.marked.push(path);
    return Promise.resolve();
  }
}

describe('TodoAttachments', (): void => {
  let notes: NotesTestBed;
  let clock: FakeClock;
  let chooser: ChosenFiles;
  let place: ChosenPlace;
  let quarantine: RecordingQuarantine;
  let opener: RecordingFileOpener;
  let microsoft: FakeSyncProvider;
  let store: TodoStore;
  let service: TodoService;
  let engine: TodoSyncEngine;
  let attachments: TodoAttachments;
  let changes: number;
  let list: TodoList;
  let todo: Todo;

  beforeEach(async (): Promise<void> => {
    notes = await NotesTestBed.create();
    clock = new FakeClock(new Date('2026-11-20T10:00:00.000Z'));
    chooser = new ChosenFiles();
    place = new ChosenPlace();
    quarantine = new RecordingQuarantine();
    opener = new RecordingFileOpener();
    microsoft = new FakeSyncProvider(TodoSyncService.MicrosoftTodo, clock);
    changes = 0;
    const shared: NoteSharedAttachments = new NoteSharedAttachments(
      notes.attachments,
      new AttachmentOpener(notes.attachments, notes.files, new RecordingAttachmentViewer(), opener, quarantine),
      chooser,
      place,
      notes.files,
      quarantine,
    );
    store = new TodoStore(notes.database, (): void => {
      void attachments.tidy();
    });
    const providers: TodoSyncProviders = new TodoSyncProviders([microsoft]);
    service = new TodoService(
      store,
      clock,
      providers,
      (): void => undefined,
      (): TodoReminderSettings => defaultTodoReminderSettings,
    );
    engine = new TodoSyncEngine(store, service, providers, clock, (): void => undefined);
    attachments = new TodoAttachments(
      new TodoAttachmentStore(notes.database),
      store,
      (): NoteSharedAttachments => shared,
      clock,
      (): void => {
        changes += 1;
      },
      (error: unknown): void => {
        throw error;
      },
    );
    list = await service.createList({ name: 'Errands' });
    todo = await service.createTodo(list.id, { title: 'Pay the builder' });
  });

  afterEach(async (): Promise<void> => {
    await notes.dispose();
  });

  async function chosen(name: string, content: string | Uint8Array): Promise<string> {
    const path: string = join(notes.folder, name);
    await writeFile(path, content);
    return path;
  }

  it('attaches chosen files and dropped ones, with their names, kinds and sizes', async (): Promise<void> => {
    chooser.paths = [await chosen('Quote.pdf', '%PDF-1.7 quote'), await chosen('Huge.zip', new Uint8Array(1))];

    await attachments.choose(todo.id, 7);
    const all: ReadonlyArray<TodoAttachment> = await attachments.add(todo.id, 'photo.txt', Buffer.from('hello'));

    expect(all).toEqual([
      expect.objectContaining({ fileName: 'Quote.pdf', mediaType: 'application/pdf', size: 14 }),
      expect.objectContaining({ fileName: 'Huge.zip', size: 1 }),
      expect.objectContaining({ fileName: 'photo.txt', mediaType: 'application/octet-stream', size: 5 }),
    ]);
    expect(changes).toBe(2);
  });

  it('attaches the same file once, under the name it first had', async (): Promise<void> => {
    await attachments.add(todo.id, 'first.txt', Buffer.from('same'));

    const all: ReadonlyArray<TodoAttachment> = await attachments.add(todo.id, 'second.txt', Buffer.from('same'));

    expect(all.map((file: TodoAttachment): string => file.fileName)).toEqual(['first.txt']);
  });

  it('refuses a file larger than a note’s attachment may be, and a to-do that is not there', async (): Promise<void> => {
    chooser.paths = [await chosen('Huge.zip', new Uint8Array(noteLimits.attachmentBytes + 1))];

    await expect(attachments.choose(todo.id, 7)).rejects.toThrow('too large');
    await service.deleteTodo(todo.id);
    await expect(attachments.add(todo.id, 'a.txt', Buffer.from('a'))).rejects.toBeInstanceOf(TodoNotFoundError);
  });

  it('opens a copy marked as downloaded, and asks first for a program', async (): Promise<void> => {
    const [file]: ReadonlyArray<TodoAttachment> = await attachments.add(todo.id, 'Quote.pdf', Buffer.from('%PDF-1'));
    const [, program]: ReadonlyArray<TodoAttachment> = await attachments.add(todo.id, 'setup.exe', Buffer.from('MZ'));
    if (file === undefined || program === undefined) {
      throw new Error('The files were not attached.');
    }

    await expect(attachments.open(todo.id, file.id, false)).resolves.toEqual({ isOpened: true });
    const held: OpenNoteAttachmentResult = await attachments.open(todo.id, program.id, false);

    expect(held).toEqual({ isOpened: false, risk: NoteAttachmentRisk.Dangerous });
    expect(opener.opened).toHaveLength(1);
    expect(opener.opened[0]).toMatch(/Quote\.pdf$/);
    expect(quarantine.marked).toEqual(opener.opened);
  });

  it('opens or saves only a file attached to the to-do named', async (): Promise<void> => {
    const other: Todo = await service.createTodo(list.id, { title: 'Other' });
    const [file]: ReadonlyArray<TodoAttachment> = await attachments.add(other.id, 'secret.txt', Buffer.from('x'));
    const kept: Attachment = await notes.attachments.addBytes('loose.txt', Buffer.from('loose'));
    if (file === undefined) {
      throw new Error('The file was not attached.');
    }

    await expect(attachments.open(todo.id, file.id, true)).rejects.toBeInstanceOf(TodoAttachmentNotFoundError);
    await expect(attachments.open(todo.id, kept.id, true)).rejects.toBeInstanceOf(TodoAttachmentNotFoundError);
    await expect(attachments.saveAs(todo.id, file.id, 7)).rejects.toBeInstanceOf(TodoAttachmentNotFoundError);
    expect(opener.opened).toEqual([]);
  });

  it('saves a copy where the user chooses, under the to-do’s name for it', async (): Promise<void> => {
    const [file]: ReadonlyArray<TodoAttachment> = await attachments.add(
      todo.id,
      'Quote: final.pdf',
      Buffer.from('%PDF'),
    );
    if (file === undefined) {
      throw new Error('The file was not attached.');
    }

    await expect(attachments.saveAs(todo.id, file.id, 7)).resolves.toBe(false);
    place.path = join(notes.folder, 'saved.pdf');
    await expect(attachments.saveAs(todo.id, file.id, 7)).resolves.toBe(true);

    expect(place.suggested).toEqual(['Quote- final.pdf', 'Quote- final.pdf']);
    await expect(readFile(place.path, 'utf8')).resolves.toBe('%PDF');
    expect(quarantine.marked).toEqual([place.path]);
  });

  it('deletes a removed file once nothing uses it, and keeps one a note uses', async (): Promise<void> => {
    const [shared, own]: ReadonlyArray<TodoAttachment> = [
      ...(await attachments.add(todo.id, 'shared.txt', Buffer.from('shared'))),
      ...(await attachments.add(todo.id, 'own.txt', Buffer.from('own'))).slice(1),
    ];
    if (shared === undefined || own === undefined) {
      throw new Error('The files were not attached.');
    }
    const note: Note = await notes.service.createNote({ body: `[shared](attachment:${shared.id})` });
    notes.clock.advance(tenMinutes);

    await attachments.remove(todo.id, shared.id);
    const left: ReadonlyArray<TodoAttachment> = await attachments.remove(todo.id, own.id);

    expect(left).toEqual([]);
    await expect(notes.attachments.bytesOf(own.id)).resolves.toBeUndefined();
    await expect(notes.attachments.bytesOf(shared.id)).resolves.toBeDefined();
    await notes.service.setNoteState(note.id, NoteState.Trashed);
    await notes.service.emptyTrash();
    await expect(notes.attachments.bytesOf(shared.id)).resolves.toBeUndefined();
  });

  it('deletes a to-do’s files with the to-do, and a list’s with the list', async (): Promise<void> => {
    const second: Todo = await service.createTodo(list.id, { title: 'Second' });
    const [first]: ReadonlyArray<TodoAttachment> = await attachments.add(todo.id, 'a.txt', Buffer.from('a'));
    const [other]: ReadonlyArray<TodoAttachment> = await attachments.add(second.id, 'b.txt', Buffer.from('b'));
    if (first === undefined || other === undefined) {
      throw new Error('The files were not attached.');
    }
    notes.clock.advance(tenMinutes);

    await service.deleteTodo(todo.id);
    await attachments.tidy();

    await expect(notes.attachments.bytesOf(first.id)).resolves.toBeUndefined();
    await expect(notes.attachments.bytesOf(other.id)).resolves.toBeDefined();
    await service.deleteList(list.id);
    await attachments.tidy();
    await expect(notes.attachments.bytesOf(other.id)).resolves.toBeUndefined();
  });

  it('gives the next occurrence of a repeating to-do the same files', async (): Promise<void> => {
    const repeating: Todo = await service.createTodo(list.id, {
      title: 'Water plants',
      due: { date: '2026-11-20' },
      repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [] },
    });
    await attachments.add(repeating.id, 'care.txt', Buffer.from('care'));

    const next: Todo | undefined = (await service.completeTodo(repeating.id, true)).next;
    if (next === undefined) {
      throw new Error('No next occurrence was made.');
    }
    notes.clock.advance(tenMinutes);
    await service.deleteTodo(repeating.id);
    await attachments.tidy();

    const [file, ...others]: ReadonlyArray<TodoAttachment> = await attachments.list(next.id);
    if (file === undefined) {
      throw new Error('The next occurrence has no files.');
    }
    expect([file, ...others].map((kept: TodoAttachment): string => kept.fileName)).toEqual(['care.txt']);
    await expect(notes.attachments.bytesOf(file.id)).resolves.toBeDefined();
  });

  it('keeps files out of a linked list’s sync, which still works', async (): Promise<void> => {
    await engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });

    await attachments.add(todo.id, 'plan.txt', Buffer.from('plan'));

    await expect(store.pendingChanges(list.id)).resolves.toEqual([]);
    clock.advance(60_000);
    await engine.sync(list.id);
    expect(microsoft.byTitle('Pay the builder')).toBeDefined();
    expect(JSON.stringify([...microsoft.items.values()])).not.toContain('plan.txt');
    await expect(attachments.list(todo.id)).resolves.toHaveLength(1);
  });
});
