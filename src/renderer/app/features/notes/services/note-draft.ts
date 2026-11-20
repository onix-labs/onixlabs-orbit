import { signal, type Signal, type WritableSignal } from '@angular/core';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';

import type { DraftPatch } from './draft-patch';
import type { DraftSaver } from './draft-saver';
import { SaveState } from './save-state';

/** How long typing pauses before an autosave, and how long before a failed save is tried again. */
const autosaveDelay: number = 800;
const retryDelay: number = 5000;

/**
 * The open note as it is being edited, saved by itself shortly after each pause in typing, and at
 * once (as a checkpoint) when the user saves or leaves it.
 *
 * Nothing typed is ever lost: every edit bumps a version, a save records the version it sent, and
 * the draft only counts as saved once a save of the latest version has been stored. A failed save
 * keeps the edits and tries again. Saves run one after another, never two at once.
 */
export class NoteDraft {
  public readonly title: WritableSignal<string>;
  public readonly body: WritableSignal<string>;
  public readonly tags: WritableSignal<ReadonlyArray<string>>;
  public readonly state: Signal<SaveState>;

  private readonly saveState: WritableSignal<SaveState> = signal<SaveState>(SaveState.Saved);
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private saving: Promise<void> = Promise.resolve();
  private version: number = 0;
  private savedVersion: number = 0;
  private isDisposed: boolean = false;

  public constructor(
    note: Note,
    private readonly save: DraftSaver,
    private readonly onSaved: (note: Note) => void,
  ) {
    this.noteId = note.id;
    this.title = signal<string>(note.customTitle);
    this.body = signal<string>(note.body);
    this.tags = signal<ReadonlyArray<string>>(note.tags);
    this.state = this.saveState.asReadonly();
  }

  public readonly noteId: NoteId;

  public get isDirty(): boolean {
    return this.version !== this.savedVersion;
  }

  public edit(patch: DraftPatch): void {
    if (patch.title !== undefined) {
      this.title.set(patch.title);
    }
    if (patch.body !== undefined) {
      this.body.set(patch.body);
    }
    if (patch.tags !== undefined) {
      this.tags.set(patch.tags);
    }
    this.version++;
    this.saveState.set(SaveState.Pending);
    this.schedule(autosaveDelay);
  }

  /**
   * Saves now, after any save already on its way.
   * @param checkpoint `true` when the user saved or left the note: keeps a revision and tells agents.
   */
  public async flush(checkpoint: boolean): Promise<void> {
    this.clearTimer();
    this.saving = this.saving.then(async (): Promise<void> => this.send(checkpoint));
    await this.saving;
  }

  /** Takes a change made elsewhere (an agent, another window), when there is nothing unsaved here. */
  public reset(note: Note): void {
    if (this.isDirty) {
      return;
    }
    this.title.set(note.customTitle);
    this.body.set(note.body);
    this.tags.set(note.tags);
  }

  public dispose(): void {
    this.isDisposed = true;
    this.clearTimer();
  }

  private async send(checkpoint: boolean): Promise<void> {
    if (!this.isDirty && !checkpoint) {
      return;
    }
    const version: number = this.version;
    this.saveState.set(SaveState.Saving);
    try {
      const note: Note = await this.save({
        id: this.noteId,
        title: this.title(),
        body: this.body(),
        tags: [...this.tags()],
        checkpoint,
      });
      this.savedVersion = Math.max(this.savedVersion, version);
      this.saveState.set(this.isDirty ? SaveState.Pending : SaveState.Saved);
      this.onSaved(note);
    } catch {
      this.saveState.set(SaveState.Failed);
      this.schedule(retryDelay);
    }
  }

  private schedule(delay: number): void {
    this.clearTimer();
    if (this.isDisposed) {
      return;
    }
    this.timer = setTimeout((): void => {
      void this.flush(false);
    }, delay);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}
