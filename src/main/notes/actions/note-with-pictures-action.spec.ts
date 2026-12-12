import { ActionEffect } from '@shared/actions/action-effect';
import type { Note } from '@shared/notes/note';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { NotesTestBed } from '../testing/notes-test-bed';
import { NoteWithPicturesAction } from './note-with-pictures-action';

const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('NoteWithPicturesAction', (): void => {
  let bed: NotesTestBed;
  let action: RegisteredAction;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    const registry: ActionRegistry = new ActionRegistry();
    new NoteWithPicturesAction(bed.service).register(registry);
    const registered: RegisteredAction | undefined = registry.get('notes.create-note-with-pictures');
    if (registered === undefined) {
      throw new Error('Not registered.');
    }
    action = registered;
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('is a change the user can undo, like creating a note', (): void => {
    expect(action.summary.effect).toBe(ActionEffect.Change);
  });

  it('keeps the pictures with the note and points the text at them', async (): Promise<void> => {
    await action.invoke({
      title: 'Comets',
      body: 'Intro\n\n![A \\[bright\\] comet](picture:0)\n\nMore',
      tags: ['web'],
      pictures: [{ fileName: 'comet.png', dataUrl: pixel }],
    });

    const note: Note | undefined = await bed.service.findNote('Comets');
    expect(note?.body).toMatch(/^Intro\n\n!\[A \\\[bright\\\] comet\]\(attachment:[0-9a-f]{64}\.png\)\n\nMore$/);
    expect(note?.tags).toEqual(['web']);
  });

  it('leaves out a picture it cannot keep, and never one from the web', async (): Promise<void> => {
    await expect(
      action.invoke({
        title: 'Bad',
        body: '![x](picture:0)',
        pictures: [{ fileName: 'x.html', dataUrl: 'data:text/html;base64,PGI+' }],
      }),
    ).rejects.toThrow();
    await action.invoke({ title: 'Gone', body: 'A ![lost](picture:3) B', pictures: [] });
    expect((await bed.service.findNote('Gone'))?.body).toBe('A  B');
  });
});
