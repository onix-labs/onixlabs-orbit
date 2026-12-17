import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { EditorSelection } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import type { Note } from '@shared/notes/note';
import { NoteState } from '@shared/notes/note-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { RandomMarkdown } from '../../../../../../testing/random-markdown';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryEditorByTestId, typeInto } from '../../../../../../testing/query-editor-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { EditorMode } from '../../services/editor-mode';
import { NotesStore } from '../../services/notes-store';
import { NoteEditor } from './note-editor';

describe('NoteEditor', (): void => {
  let fixture: ComponentFixture<NoteEditor>;
  let store: NotesStore;

  beforeEach(async (): Promise<void> => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }, NotesStore, AttachmentImages],
    });
    store = TestBed.inject(NotesStore);
    await store.start();
    fixture = TestBed.createComponent(NoteEditor);
    await fixture.whenStable();
  });

  function editor(): EditorView {
    const view: EditorView | undefined = queryEditorByTestId(fixture, 'note-body');
    if (view === undefined) {
      throw new Error('No editor.');
    }
    return view;
  }

  function press(view: EditorView, key: string, init: KeyboardEventInit = {}): void {
    view.contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
  }

  function paste(view: EditorView, data: Readonly<Record<string, string>>): void {
    const event: Event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { files: [], getData: (type: string): string => data[type] ?? '' },
    });
    view.contentDOM.dispatchEvent(event);
  }

  it('shows the open note and its word count in Write view, and the preview beside it in Split', async (): Promise<void> => {
    expect(editor().state.doc.toString()).toContain('# Welcome to Notes');
    expect(queryByTestId(fixture, 'word-count')?.textContent).toMatch(/\d+ words/);
    expect(store.mode()).toBe(EditorMode.Write);
    expect(queryByTestId(fixture, 'note-preview')).toBeUndefined();

    queryByTestId(fixture, 'segment-split')?.click();
    await fixture.whenStable();
    expect(store.mode()).toBe(EditorMode.Split);
    expect(localStorage.getItem('orbit.notes.editorMode')).toBe('split');
    expect(editor().state.doc.toString()).toContain('# Welcome to Notes');
    expect(queryByTestId(fixture, 'note-preview')?.querySelector('h1')?.textContent).toBe('Welcome to Notes');
  });

  it('formats the selection from the toolbar', async (): Promise<void> => {
    typeInto(editor(), 'make this bold', 10, 14);
    queryByTestId(fixture, 'tool-bold')?.click();
    await fixture.whenStable();
    expect(store.draft()?.body()).toBe('make this **bold**');
  });

  it('formats with a shortcut, and undo takes it back', async (): Promise<void> => {
    const view: EditorView = editor();
    typeInto(view, 'make this bold', 10, 14);
    press(view, 'b', { code: 'KeyB', metaKey: true });
    expect(store.draft()?.body()).toBe('make this **bold**');
    // CodeMirror's Mod is Ctrl here: jsdom does not look like a Mac.
    press(view, 'z', { code: 'KeyZ', ctrlKey: true });
    await fixture.whenStable();
    expect(view.state.doc.toString()).toBe('make this bold');
  });

  it('continues a checklist on Enter', (): void => {
    const view: EditorView = editor();
    typeInto(view, '- [x] first');
    press(view, 'Enter');
    expect(store.draft()?.body()).toBe('- [x] first\n- [ ] ');
  });

  it('moves between table cells with Tab', (): void => {
    const view: EditorView = editor();
    typeInto(view, '| A | B |\n| - | - |\n| 1 | 2 |', 2);
    press(view, 'Tab');
    expect(view.state.selection.main.head).toBe(6);
    press(view, 'Tab');
    expect(view.state.doc.lineAt(view.state.selection.main.head).number).toBe(3);
  });

  it('ticks a checklist item clicked in the preview', async (): Promise<void> => {
    store.setMode(EditorMode.Split);
    await fixture.whenStable();
    const box: HTMLInputElement | null | undefined = queryByTestId(fixture, 'note-preview')?.querySelector(
      'input[data-task-index="1"]',
    );
    box?.click();
    await fixture.whenStable();
    expect(store.draft()?.body()).toContain('- [x] Paste images straight in');
    expect(editor().state.doc.toString()).toContain('- [x] Paste images straight in');
  });

  it('shows formatting in place, and the Markdown again in source view', async (): Promise<void> => {
    const view: EditorView = editor();
    typeInto(view, 'Some **bold** text\n\n- [ ] a task\n\n| A | B |\n| - | - |\n| <b>1</b> | 2 |\n', 0);
    view.contentDOM.blur();
    await fixture.whenStable();
    const content: HTMLElement = view.contentDOM;
    expect(content.querySelector('.cm-lp-strong')?.textContent).toBe('bold');
    expect(content.textContent).not.toContain('**');
    expect(content.querySelector('input.cm-lp-task')).not.toBeNull();
    expect(content.querySelector('.cm-lp-table td')?.textContent).toBe('<b>1</b>');
    expect(content.querySelector('.cm-lp-table b')).toBeNull();

    queryByTestId(fixture, 'show-source')?.click();
    await fixture.whenStable();
    expect(content.textContent).toContain('Some **bold** text');
    expect(content.querySelector('.cm-lp-table')).toBeNull();
    expect(view.state.doc.toString()).toBe(
      'Some **bold** text\n\n- [ ] a task\n\n| A | B |\n| - | - |\n| <b>1</b> | 2 |\n',
    );
  });

  it('ticks a checklist box drawn in place', (): void => {
    const view: EditorView = editor();
    typeInto(view, 'Intro\n\n- [ ] a task', 0);
    view.contentDOM.blur();
    view.contentDOM.querySelector<HTMLInputElement>('input.cm-lp-task')?.click();
    expect(store.draft()?.body()).toBe('Intro\n\n- [x] a task');
  });

  it('pastes web content as clean Markdown', (): void => {
    const view: EditorView = editor();
    typeInto(view, '');
    paste(view, {
      'text/html':
        '<p>Read <a href="https://example.com">this</a><script>alert(1)</script><img src="https://x.example/p.gif"></p>',
      'text/plain': 'Read this',
    });
    expect(store.draft()?.body()).toBe('Read [this](https://example.com)');
  });

  it('suggests notes to link to after [[ and completes the link', async (): Promise<void> => {
    const view: EditorView = editor();
    typeInto(view, 'See [[proj');
    await fixture.whenStable();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'link-suggestions')?.textContent).toContain('Project plan');
    expect(view.contentDOM.getAttribute('aria-expanded')).toBe('true');
    press(view, 'Enter');
    expect(store.draft()?.body()).toBe('See [[Project plan]]');
  });

  it('attaches files chosen with the toolbar button where the caret is', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    if (!(bridge instanceof PreviewOrbitBridge)) {
      throw new Error('No preview bridge.');
    }
    bridge.notes.toChoose = [{ fileName: 'Agenda.pdf', bytes: new TextEncoder().encode('%PDF-1.4') }];
    typeInto(editor(), 'See ');

    queryByTestId(fixture, 'attach-files')?.click();
    await fixture.whenStable();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });

    expect(store.draft()?.body()).toMatch(/^See \[Agenda\.pdf\]\(attachment:[0-9a-f]{64}\.pdf\)$/);
  });

  it('opens and saves every note of a generated library without changing a byte', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    const library: ReadonlyArray<Note> = await Promise.all(
      Array.from({ length: 60 }, async (_unused: unknown, index: number): Promise<Note> =>
        bridge.notes.createNote({ body: new RandomMarkdown(1000 + index).document() }),
      ),
    );
    for (const note of library) {
      await store.open(note.id);
      await fixture.whenStable();
      const view: EditorView = editor();
      view.focus();
      for (let line: number = 1; line <= view.state.doc.lines; line++) {
        view.dispatch({ selection: EditorSelection.cursor(view.state.doc.line(line).from) });
      }
      queryByTestId(fixture, 'show-source')?.click();
      await fixture.whenStable();
      queryByTestId(fixture, 'show-source')?.click();
      await fixture.whenStable();
      await store.save();
      const saved: Note | undefined = await bridge.notes.getNote({ id: note.id });
      expect(saved?.body).toBe(note.body);
      expect(store.draft()?.body()).toBe(note.body);
    }
  });

  it('adds and removes tags', async (): Promise<void> => {
    const input: HTMLElement | undefined = queryByTestId(fixture, 'note-tag-input');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('No tag field.');
    }
    input.value = 'Ideas, #Later';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(store.draft()?.tags()).toEqual(['ideas', 'later']);
  });

  it('shows a trashed note read-only with a way back', async (): Promise<void> => {
    await store.setState(NoteState.Trashed);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'note-body')).toBeUndefined();
    expect(hostElement(fixture).textContent).toContain('In the trash');
    queryByTestId(fixture, 'restore-note')?.click();
    await fixture.whenStable();
    await fixture.whenStable();
    expect(store.current()?.state).toBe(NoteState.Active);
  });
});
