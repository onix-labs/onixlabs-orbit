import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ActionSummary } from '@shared/actions/action-summary';
import type { Note } from '@shared/notes/note';
import { NoteState } from '@shared/notes/note-state';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { NotesTestBed } from '../testing/notes-test-bed';
import { NotesActions } from './notes-actions';

describe('NotesActions', (): void => {
  let bed: NotesTestBed;
  let registry: ActionRegistry;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    registry = new ActionRegistry();
    new NotesActions(bed.service).register(registry);
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  async function invoke(name: string, input: unknown): Promise<unknown> {
    const action: RegisteredAction | undefined = registry.get(name);
    if (action === undefined) {
      throw new Error(`${name} is not registered.`);
    }
    return action.invoke(input);
  }

  it('registers each action with an honest effect', (): void => {
    expect(
      registry
        .list(OrbitPartName.Notes)
        .map((action: ActionSummary): [string, ActionEffect] => [action.name, action.effect]),
    ).toEqual([
      ['notes.search-notes', ActionEffect.Read],
      ['notes.read-note', ActionEffect.Read],
      ['notes.create-note', ActionEffect.Change],
      ['notes.update-note', ActionEffect.Change],
      ['notes.delete-note', ActionEffect.Delete],
      ['notes.list-notebooks', ActionEffect.Read],
    ]);
  });

  it('creates, searches, reads, appends to and trashes a note', async (): Promise<void> => {
    const created: unknown = await invoke('notes.create-note', { body: '# Ideas\n\nA reading lamp' });
    const note: Note | undefined = await bed.service.findNote('Ideas');
    expect(created).toMatchObject({ title: 'Ideas' });
    await expect(invoke('notes.search-notes', { query: 'lamp' })).resolves.toMatchObject([{ title: 'Ideas' }]);
    await expect(invoke('notes.read-note', { title: 'ideas' })).resolves.toMatchObject({ found: true });
    await invoke('notes.update-note', { id: note?.id, mode: 'append', text: '- A desk' });
    await expect(bed.service.getNote(note?.id ?? (await bed.service.createNote({})).id)).resolves.toMatchObject({
      body: '# Ideas\n\nA reading lamp\n\n- A desk',
    });
    expect(await bed.service.listRevisions(note?.id ?? (await bed.service.createNote({})).id)).toHaveLength(1);
    await expect(invoke('notes.delete-note', { id: note?.id })).resolves.toMatchObject({ state: NoteState.Trashed });
  });

  it('refuses a read with neither an id nor a title', async (): Promise<void> => {
    await expect(invoke('notes.read-note', {})).rejects.toThrow();
    await expect(invoke('notes.read-note', { title: 'Nothing' })).resolves.toEqual({ found: false, note: undefined });
  });

  it('lists notebooks', async (): Promise<void> => {
    await bed.service.createNotebook({ name: 'Work' });
    await expect(invoke('notes.list-notebooks', {})).resolves.toMatchObject([{ name: 'Work', noteCount: 0 }]);
  });
});
