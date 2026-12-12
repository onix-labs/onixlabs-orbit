import { appleNotesScripts } from '../import/apple/apple-notes-scripts';
import { NotesScriptRunner } from '../import/apple/notes-script-runner';
import type { AppleNoteBody } from '../import/apple/apple-note-body';
import type { AppleNoteListing } from '../import/apple/apple-note-listing';

/**
 * Stands in for the Notes app: answers the listing and bodies scripts from what the test gave it,
 * and remembers each run's input.
 */
export class FakeNotesScriptRunner extends NotesScriptRunner {
  public listing: ReadonlyArray<AppleNoteListing> = [];
  public readonly bodies: Map<string, string> = new Map<string, string>();
  public readonly inputs: Array<unknown> = [];
  public answer: string | undefined = undefined;

  public async run(script: string, input: unknown): Promise<string> {
    this.inputs.push(input);
    if (this.answer !== undefined) {
      return Promise.resolve(this.answer);
    }
    if (script === appleNotesScripts.list) {
      return Promise.resolve(JSON.stringify(this.listing));
    }
    const ids: ReadonlyArray<string> = this.listing
      .map((note: AppleNoteListing): string => note.id)
      .filter((id: string): boolean => JSON.stringify(input).includes(JSON.stringify(id)));
    const answered: ReadonlyArray<AppleNoteBody> = ids
      .filter((id: string): boolean => this.bodies.has(id))
      .map((id: string): AppleNoteBody => ({ id, body: this.bodies.get(id) ?? '' }));
    return Promise.resolve(JSON.stringify(answered));
  }
}
