import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { NoteLink } from '@shared/notes/note-link';
import { isNoteId } from '@shared/notes/is-note-id';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { LinkSuggestions } from './link-suggestions';

describe('LinkSuggestions', (): void => {
  it('lists the notes and reports the one chosen', async (): Promise<void> => {
    const id: string = 'note-00000000-0000-4000-8000-000000000001';
    if (!isNoteId(id)) {
      throw new Error('Bad test id.');
    }
    const fixture: ComponentFixture<LinkSuggestions> = TestBed.createComponent(LinkSuggestions);
    fixture.componentRef.setInput('links', [{ id, title: 'Project plan' }]);
    const chosen: Array<NoteLink> = [];
    fixture.componentInstance.chosen.subscribe((link: NoteLink): void => {
      chosen.push(link);
    });
    await fixture.whenStable();
    const item: HTMLElement | null = hostElement(fixture).querySelector('[role="option"]');
    expect(item?.getAttribute('aria-selected')).toBe('true');
    item?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(chosen).toEqual([{ id, title: 'Project plan' }]);
  });
});
