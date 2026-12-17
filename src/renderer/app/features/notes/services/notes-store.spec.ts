import { TestBed } from '@angular/core/testing';
import type { Note } from '@shared/notes/note';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { Notebook } from '@shared/notes/notebook';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from './attachment-images';
import { EditorMode } from './editor-mode';
import { NotesStore } from './notes-store';

describe('NotesStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: NotesStore;

  beforeEach(async (): Promise<void> => {
    localStorage.clear();
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [{ provide: OrbitBridge, useValue: bridge }, NotesStore, AttachmentImages],
    });
    store = TestBed.inject(NotesStore);
    await store.start();
  });

  function freshStore(): NotesStore {
    return TestBed.runInInjectionContext(
      (): NotesStore => new NotesStore(bridge, TestBed.inject(AttachmentImages), TestBed.inject(PebbleToasts)),
    );
  }

  it('opens notes in Write view until another view is chosen, and keeps that choice for next time', (): void => {
    expect(store.mode()).toBe(EditorMode.Write);
    store.setMode(EditorMode.Split);
    expect(store.mode()).toBe(EditorMode.Split);
    expect(freshStore().mode()).toBe(EditorMode.Split);
    store.setMode(EditorMode.Preview);
    expect(freshStore().mode()).toBe(EditorMode.Preview);
  });

  it('opens in Write view when the view kept is not one it knows', (): void => {
    localStorage.setItem('orbit.notes.editorMode', 'sideways');
    expect(freshStore().mode()).toBe(EditorMode.Write);
  });

  function titles(): ReadonlyArray<string> {
    return store.notes().map((note: NoteSummary): string => note.title);
  }

  it('loads a long list a page at a time, as it is scrolled', async (): Promise<void> => {
    const already: number = store.notes().length;
    for (let index: number = 0; index < 450; index++) {
      await bridge.notes.createNote({ title: `Bulk ${String(index)}` });
    }
    await store.loadNotes();
    expect(store.notes()).toHaveLength(200);
    await store.loadMore();
    expect(store.notes()).toHaveLength(400);
    await store.loadMore();
    await store.loadMore();
    expect(store.notes()).toHaveLength(450 + already);
    // A change elsewhere reloads as many as were showing, so the place in the list is kept.
    await store.loadNotes();
    expect(store.notes()).toHaveLength(450 + already);
  });

  it('says how many notes a rename changed, with an Undo', (): void => {
    const toasts: PebbleToasts = TestBed.inject(PebbleToasts);
    bridge.notes.announceLinksRenamed({
      renameId: '6f1d8e2a-6c3b-4f1e-9a52-1b2c3d4e5f60',
      noteId: store.current()?.id ?? never(),
      from: 'Plan',
      to: 'Roadmap',
      notes: 12,
    });
    expect(toasts.toasts().at(-1)).toMatchObject({
      message: 'Updated the links to “Roadmap” in 12 notes.',
      action: { label: 'Undo' },
    });
  });

  it('opens the first note once loaded', (): void => {
    expect(store.current()?.title).toBe('Welcome to Notes');
    expect(store.draft()?.body()).toContain('Welcome to Notes');
  });

  it('creates a note in the notebook being shown', async (): Promise<void> => {
    const work: Notebook | undefined = store
      .notebooks()
      .find((notebook: Notebook): boolean => notebook.name === 'Work');
    await store.chooseNotebook(work?.id ?? store.notebooks()[0]?.id ?? never());
    await store.create();
    expect(store.current()?.notebookId).toBe(work?.id);
  });

  it('opens a [[link]], creating the note when there is none yet', async (): Promise<void> => {
    await store.openLink('project plan');
    expect(store.current()?.title).toBe('Project plan');
    await store.openLink('Holiday ideas');
    expect(store.current()?.title).toBe('Holiday ideas');
    expect(store.current()?.body).toBe('# Holiday ideas\n\n');
  });

  it('shows backlinks for the open note', async (): Promise<void> => {
    await store.openLink('Project plan');
    await Promise.resolve();
    expect(
      store
        .backlinks()
        .map((note: NoteSummary): string => note.title)
        .sort(),
    ).toEqual(['Standup, Monday', 'Welcome to Notes']);
  });

  it('takes a change made elsewhere into the open note when nothing is unsaved', async (): Promise<void> => {
    const open: Note | undefined = store.current();
    await bridge.notes.updateNote({ id: open?.id ?? never(), body: '# Welcome to Notes\n\nAn agent added this.' });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(store.draft()?.body()).toBe('# Welcome to Notes\n\nAn agent added this.');
  });

  it('moves a note to the trash and back', async (): Promise<void> => {
    await store.setState(NoteState.Trashed);
    expect(store.isReadOnly()).toBe(true);
    await store.chooseScope(NoteScope.Trash);
    expect(titles()).toEqual(['Welcome to Notes']);
    await store.setState(NoteState.Active);
    expect(store.isReadOnly()).toBe(false);
  });

  it('opens the same note again after leaving the screen and coming back', async (): Promise<void> => {
    await store.openLink('Reading list');
    await store.stop();
    expect(store.current()).toBeUndefined();
    await store.start();
    expect(store.current()?.title).toBe('Reading list');
    store.edit({ body: '# Reading list\n\nStill saves' });
    await store.save();
    await expect(bridge.notes.findNote({ title: 'Reading list' })).resolves.toMatchObject({
      body: '# Reading list\n\nStill saves',
    });
  });

  it('holds the editor still while another note is on its way in', async (): Promise<void> => {
    const project: Note | undefined = await bridge.notes.findNote({ title: 'Project plan' });

    const opening: Promise<void> = store.open(project?.id ?? never());

    expect(store.isOpening()).toBe(true);
    await opening;
    expect(store.isOpening()).toBe(false);
    expect(store.current()?.title).toBe('Project plan');
  });

  it('keeps what was typed into a note after it was left, as another opened', async (): Promise<void> => {
    const welcome: Note | undefined = store.current();
    const project: Note | undefined = await bridge.notes.findNote({ title: 'Project plan' });

    const opening: Promise<void> = store.open(project?.id ?? never());
    store.edit({ body: '# Welcome to Notes\n\nTyped as it went' });
    await opening;

    expect(store.current()?.title).toBe('Project plan');
    await expect
      .poll(async (): Promise<string | undefined> => (await bridge.notes.getNote({ id: welcome?.id ?? never() }))?.body)
      .toBe('# Welcome to Notes\n\nTyped as it went');
  });

  it('ticks a checklist item in the open note', (): void => {
    store.toggleTask(1);
    expect(store.draft()?.body()).toContain('- [x] Paste images straight in');
  });

  it('saves the open note before printing it', async (): Promise<void> => {
    store.edit({ body: '# Welcome to Notes\n\nPrinted as typed' });
    await store.printNote();
    expect(bridge.notes.requests.slice(-2)).toEqual(['updateNote', 'printNote']);
  });

  it('starts a note from a template, and keeps the open note as one', async (): Promise<void> => {
    expect(store.templates().map((template: NoteTemplate): string => template.name)).toEqual([
      'Daily log',
      'Meeting notes',
    ]);
    await store.createFromTemplate(store.templates()[1]?.id ?? never());
    expect(store.current()?.title).toMatch(/^Meeting: /);
    expect(store.current()?.tags).toEqual(['meeting']);

    await store.saveAsTemplate('Weekly review');

    expect(store.templates().map((template: NoteTemplate): string => template.name)).toContain('Weekly review');
  });

  function never(): never {
    throw new Error('Missing test data.');
  }
});
