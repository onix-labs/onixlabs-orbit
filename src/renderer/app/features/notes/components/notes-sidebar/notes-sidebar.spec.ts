import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { NotesStore } from '../../services/notes-store';
import { NotesSidebar } from './notes-sidebar';

describe('NotesSidebar', (): void => {
  let fixture: ComponentFixture<NotesSidebar>;
  let store: NotesStore;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }, NotesStore, AttachmentImages],
    });
    store = TestBed.inject(NotesStore);
    await store.start();
    fixture = TestBed.createComponent(NotesSidebar);
    await fixture.whenStable();
  });

  it('shows the notebooks as a tree, the pinned notes and the tags', (): void => {
    const text: string = hostElement(fixture).textContent;
    expect(text).toContain('Welcome to Notes');
    expect(queryByTestId(fixture, 'notebook-Work')).toBeDefined();
    expect(queryByTestId(fixture, 'notebook-Meetings')?.parentElement?.style.paddingLeft).toBe('0.875rem');
    expect(queryByTestId(fixture, 'tag-reading')).toBeDefined();
  });

  it('filters the list by notebook, tag and scope', async (): Promise<void> => {
    queryByTestId(fixture, 'notebook-Work')?.click();
    await fixture.whenStable();
    expect(store.heading()).toBe('Work');
    expect(store.notes().map((note: { readonly title: string }): string => note.title)).toEqual([
      'Standup, Monday',
      'Project plan',
    ]);
    queryByTestId(fixture, 'tag-reading')?.click();
    await fixture.whenStable();
    expect(store.heading()).toBe('#reading');
    queryByTestId(fixture, 'scope-trash')?.click();
    await fixture.whenStable();
    expect(store.notes()).toEqual([]);
  });
});
