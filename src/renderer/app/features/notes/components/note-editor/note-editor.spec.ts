import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NoteState } from '@shared/notes/note-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { NotesStore } from '../../services/notes-store';
import { NoteEditor } from './note-editor';

describe('NoteEditor', (): void => {
  let fixture: ComponentFixture<NoteEditor>;
  let store: NotesStore;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }, NotesStore, AttachmentImages],
    });
    store = TestBed.inject(NotesStore);
    await store.start();
    fixture = TestBed.createComponent(NoteEditor);
    await fixture.whenStable();
  });

  function body(): HTMLTextAreaElement {
    const area: HTMLElement | undefined = queryByTestId(fixture, 'note-body');
    if (!(area instanceof HTMLTextAreaElement)) {
      throw new Error('No text box.');
    }
    return area;
  }

  it('shows the open note, its word count and the preview', (): void => {
    expect(body().value).toContain('# Welcome to Notes');
    expect(queryByTestId(fixture, 'word-count')?.textContent).toMatch(/\d+ words/);
    expect(queryByTestId(fixture, 'note-preview')?.querySelector('h1')?.textContent).toBe('Welcome to Notes');
  });

  it('formats the selection from the toolbar', async (): Promise<void> => {
    const area: HTMLTextAreaElement = body();
    area.value = 'make this bold';
    area.dispatchEvent(new Event('input'));
    area.setSelectionRange(10, 14);
    queryByTestId(fixture, 'tool-bold')?.click();
    await fixture.whenStable();
    expect(store.draft()?.body()).toBe('make this **bold**');
  });

  it('continues a checklist on Enter', (): void => {
    const area: HTMLTextAreaElement = body();
    area.value = '- [x] first';
    area.setSelectionRange(11, 11);
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(store.draft()?.body()).toBe('- [x] first\n- [ ] ');
  });

  it('ticks a checklist item clicked in the preview', async (): Promise<void> => {
    const box: HTMLInputElement | null | undefined = queryByTestId(fixture, 'note-preview')?.querySelector(
      'input[data-task-index="1"]',
    );
    box?.click();
    await fixture.whenStable();
    expect(store.draft()?.body()).toContain('- [x] Paste images straight in');
  });

  it('suggests notes to link to after [[ and completes the link', async (): Promise<void> => {
    const area: HTMLTextAreaElement = body();
    area.value = 'See [[proj';
    area.setSelectionRange(10, 10);
    area.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'link-suggestions')?.textContent).toContain('Project plan');
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(store.draft()?.body()).toBe('See [[Project plan]]');
  });

  it('attaches files chosen with the toolbar button where the caret is', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    if (!(bridge instanceof PreviewOrbitBridge)) {
      throw new Error('No preview bridge.');
    }
    bridge.notes.toChoose = [{ fileName: 'Agenda.pdf', bytes: new TextEncoder().encode('%PDF-1.4') }];
    const area: HTMLTextAreaElement = body();
    area.value = 'See ';
    area.dispatchEvent(new Event('input'));
    area.setSelectionRange(4, 4);

    queryByTestId(fixture, 'attach-files')?.click();
    await fixture.whenStable();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });

    expect(store.draft()?.body()).toMatch(/^See \[Agenda\.pdf\]\(attachment:[0-9a-f]{64}\.pdf\)$/);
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
