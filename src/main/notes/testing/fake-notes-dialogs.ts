import type { NoteExportFormat } from '@shared/notes/note-export-format';

import { NotesDialogs } from '../dialogs/notes-dialogs';

/**
 * Dialogs that answer with whatever the test chose, and remember what was revealed.
 */
export class FakeNotesDialogs extends NotesDialogs {
  public answer: string | undefined = undefined;
  public readonly revealed: Array<string> = [];

  public async chooseImportFolder(_senderId: number): Promise<string | undefined> {
    return Promise.resolve(this.answer);
  }

  public async chooseNotionExport(_senderId: number): Promise<string | undefined> {
    return Promise.resolve(this.answer);
  }

  public async chooseEvernoteExports(_senderId: number): Promise<ReadonlyArray<string> | undefined> {
    return Promise.resolve(this.answer === undefined ? undefined : [this.answer]);
  }

  public async chooseExportFolder(_senderId: number): Promise<string | undefined> {
    return Promise.resolve(this.answer);
  }

  public async chooseMirrorFolder(_senderId: number): Promise<string | undefined> {
    return Promise.resolve(this.answer);
  }

  public async chooseExportFile(
    _senderId: number,
    suggestedName: string,
    _format: NoteExportFormat,
  ): Promise<string | undefined> {
    return Promise.resolve(this.answer === undefined ? undefined : `${this.answer}/${suggestedName}`);
  }

  public reveal(path: string): void {
    this.revealed.push(path);
  }
}
