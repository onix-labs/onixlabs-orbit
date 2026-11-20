import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { NotesStore } from '../../services/notes-store';
import { NoteList } from './note-list';

describe('NoteList', (): void => {
  let fixture: ComponentFixture<NoteList>;
  let store: NotesStore;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OrbitBridge, useValue: new PreviewOrbitBridge() },
        NotesStore,
        AttachmentImages,
      ],
    });
    store = TestBed.inject(NotesStore);
    await store.start();
    fixture = TestBed.createComponent(NoteList);
    await fixture.whenStable();
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  it('lists the notes with the pinned one first and a preview of each', (): void => {
    const items: ReadonlyArray<Element> = [...hostElement(fixture).querySelectorAll('pebble-list-item')];
    expect(items[0]?.textContent).toContain('Welcome to Notes');
    expect(queryByTestId(fixture, 'note-Reading list')?.textContent).toContain('The Pragmatic Programmer');
  });

  it('searches as the user types and says when nothing matches', async (): Promise<void> => {
    vi.useFakeTimers();
    const input: HTMLInputElement | null | undefined = queryByTestId(fixture, 'note-search')?.querySelector('input');
    if (input === null || input === undefined) {
      throw new Error('No search field.');
    }
    input.value = 'philosophy';
    input.dispatchEvent(new Event('input'));
    await vi.advanceTimersByTimeAsync(300);
    await fixture.whenStable();
    expect(store.notes().map((note: { readonly title: string }): string => note.title)).toEqual(['Reading list']);
    input.value = 'zebra';
    input.dispatchEvent(new Event('input'));
    await vi.advanceTimersByTimeAsync(300);
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('Nothing matches');
  });

  it('opens a note when it is chosen', async (): Promise<void> => {
    queryByTestId(fixture, 'note-Project plan')?.querySelector('button')?.click();
    await fixture.whenStable();
    expect(store.current()?.title).toBe('Project plan');
  });
});
