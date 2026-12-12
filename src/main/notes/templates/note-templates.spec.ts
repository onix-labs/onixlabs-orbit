import type { Note } from '@shared/notes/note';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { TemplateStore } from '../storage/template-store';
import { NotesTestBed } from '../testing/notes-test-bed';
import { NoteTemplates } from './note-templates';

describe('NoteTemplates', (): void => {
  let bed: NotesTestBed;
  let templates: NoteTemplates;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    templates = new NoteTemplates(new TemplateStore(bed.database, bed.rows), bed.service, bed.clock, 'en-GB');
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  function named(list: ReadonlyArray<NoteTemplate>, name: string): NoteTemplate {
    const found: NoteTemplate | undefined = list.find((each: NoteTemplate): boolean => each.name === name);
    if (found === undefined) {
      throw new Error(`No template ${name}.`);
    }
    return found;
  }

  it('starts with meeting notes and a daily log', async (): Promise<void> => {
    const list: ReadonlyArray<NoteTemplate> = await templates.list();
    expect(list.map((each: NoteTemplate): string => each.name)).toEqual(['Daily log', 'Meeting notes']);
    expect(named(list, 'Meeting notes').tags).toEqual(['meeting']);
  });

  it('makes a note from a template with the date filled in, in the notebook given', async (): Promise<void> => {
    const work: Notebook = await bed.service.createNotebook({ name: 'Work' });
    const meeting: NoteTemplate = named(await templates.list(), 'Meeting notes');

    const note: Note = await templates.createFrom(meeting.id, work.id);

    expect(note.title).toMatch(/^Meeting: Friday,? 20 November 2026$/);
    expect(note.body).toContain('## Actions');
    expect(note.tags).toEqual(['meeting']);
    expect(note.notebookId).toBe(work.id);
  });

  it('keeps any note as a template, replacing one of the same name', async (): Promise<void> => {
    const first: Note = await bed.service.createNote({ title: 'Review {{date}}', body: 'Went well', tags: ['retro'] });
    const kept: NoteTemplate = await templates.save(first.id, 'Retro');
    const second: Note = await bed.service.createNote({ title: 'Review', body: 'Went better' });

    const replaced: NoteTemplate = await templates.save(second.id, '  retro ');

    expect(replaced.id).toBe(kept.id);
    expect(replaced).toMatchObject({ name: 'retro', title: 'Review', body: 'Went better', tags: [] });
    expect(await templates.list()).toHaveLength(3);
    const made: Note = await templates.createFrom(kept.id, undefined);
    expect(made.body).toBe('Went better');
  });

  it('deletes a template, and refuses to make a note from one that is gone', async (): Promise<void> => {
    const daily: NoteTemplate = named(await templates.list(), 'Daily log');
    await expect(templates.delete(daily.id)).resolves.toBe(true);
    await expect(templates.delete(daily.id)).resolves.toBe(false);
    await expect(templates.createFrom(daily.id, undefined)).rejects.toThrow('There is no such template.');
  });
});
