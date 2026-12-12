import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { EditorView } from '@codemirror/view';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryEditorByTestId, typeInto } from '../../../../../../testing/query-editor-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { NotesStore } from '../../services/notes-store';
import { NotesPage } from './notes-page';

describe('NotesPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<NotesPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }, NotesStore, AttachmentImages],
    });
    fixture = TestBed.createComponent(NotesPage);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  it('shows the three panes with the first note open', (): void => {
    expect(queryByTestId(fixture, 'notes-sidebar')).toBeDefined();
    expect(queryByTestId(fixture, 'note-list')).toBeDefined();
    expect(queryByTestId(fixture, 'note-title')).toBeDefined();
    expect(hostElement(fixture).textContent).toContain('Welcome to Notes');
  });

  it('saves what is typed after a pause', async (): Promise<void> => {
    vi.useFakeTimers();
    const view: EditorView | undefined = queryEditorByTestId(fixture, 'note-body');
    if (view === undefined) {
      throw new Error('No editor.');
    }
    typeInto(view, '# Welcome to Notes\n\nTyped in the test');
    await vi.advanceTimersByTimeAsync(1000);
    await fixture.whenStable();
    const store: NotesStore = TestBed.inject(NotesStore);
    await expect(
      bridge.notes.getNote({ id: store.current()?.id ?? store.notes()[0]?.id ?? never() }),
    ).resolves.toMatchObject({
      body: '# Welcome to Notes\n\nTyped in the test',
    });
    expect(queryByTestId(fixture, 'save-state')?.textContent).toBe('Saved');
  });

  it('creates a note on File › New (⌘N, sent as new=1) and saves the open one first', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/?new=1');
    await fixture.whenStable();
    await fixture.whenStable();
    expect(bridge.notes.requests).toContain('updateNote:checkpoint');
    expect(bridge.notes.requests).toContain('createNote');
    expect(router.url).toBe('/');
  });

  it('opens today’s note on File › Today’s Note (sent as today=1), made from the daily log', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/?today=1');
    await fixture.whenStable();
    await fixture.whenStable();
    expect(bridge.notes.requests).toContain('openDailyNote');
    expect(TestBed.inject(NotesStore).current()?.tags).toEqual(['daily']);
    expect(router.url).toBe('/');
  });

  it('saves the open note as a checkpoint when the page goes', async (): Promise<void> => {
    fixture.destroy();
    await Promise.resolve();
    expect(bridge.notes.requests).toContain('updateNote:checkpoint');
  });

  function never(): never {
    throw new Error('No note open.');
  }
});
