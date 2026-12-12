import type { Note } from '@shared/notes/note';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { NoteState } from '@shared/notes/note-state';
import type { NoteTemplate } from '@shared/notes/note-template';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DailyNoteStore } from '../storage/daily-note-store';
import { TemplateStore } from '../storage/template-store';
import { NotesTestBed } from '../testing/notes-test-bed';
import { DailyNotes } from './daily-notes';
import { NoteTemplates } from './note-templates';

const day: number = 24 * 60 * 60 * 1000;

describe('DailyNotes', (): void => {
  let bed: NotesTestBed;
  let store: TemplateStore;
  let daily: DailyNotes;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    store = new TemplateStore(bed.database, bed.rows);
    const templates: NoteTemplates = new NoteTemplates(store, bed.service, bed.clock, 'en-GB');
    daily = new DailyNotes(
      new DailyNoteStore(bed.database, bed.rows),
      store,
      templates,
      bed.service,
      bed.clock,
      'en-GB',
    );
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('makes today’s note from the daily log once, and answers the same note after', async (): Promise<void> => {
    const first: Note = await daily.today();
    const again: Note = await daily.today();

    expect(first.title).toMatch(/^Friday,? 20 November 2026$/);
    expect(first.body).toContain('## Plan');
    expect(first.tags).toEqual(['daily']);
    expect(again.id).toBe(first.id);
  });

  it('gives two windows asking at once the one note', async (): Promise<void> => {
    const [left, right]: [Note, Note] = await Promise.all([daily.today(), daily.today()]);
    expect(left.id).toBe(right.id);
    expect(await bed.service.listNotes({ scope: NoteScope.All, sort: NoteSort.Title })).toHaveLength(1);
  });

  it('makes a new note the next day, and after the day’s note went to the trash', async (): Promise<void> => {
    const friday: Note = await daily.today();
    bed.clock.advance(day);
    const saturday: Note = await daily.today();
    expect(saturday.id).not.toBe(friday.id);

    await bed.service.setNoteState(saturday.id, NoteState.Trashed);
    const replaced: Note = await daily.today();

    expect(replaced.id).not.toBe(saturday.id);
  });

  it('uses the template chosen, or a plain dated note when none is', async (): Promise<void> => {
    const meeting: NoteTemplate | undefined = (await store.list()).find(
      (each: NoteTemplate): boolean => each.name === 'Meeting notes',
    );
    await daily.chooseTemplate(meeting?.id);
    expect((await daily.today()).tags).toEqual(['meeting']);
    expect((await store.list()).filter((each: NoteTemplate): boolean => each.isDaily)).toHaveLength(1);

    await daily.chooseTemplate(undefined);
    bed.clock.advance(day);
    const plain: Note = await daily.today();

    expect(plain.body).toMatch(/^# Saturday,? 21 November 2026\n\n$/);
    expect(plain.tags).toEqual([]);
  });
});
