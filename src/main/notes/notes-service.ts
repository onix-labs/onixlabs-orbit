import type { AddAttachmentRequest } from '@shared/notes/add-attachment-request';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { CreateNoteRequest } from '@shared/notes/create-note-request';
import type { CreateNotebookRequest } from '@shared/notes/create-notebook-request';
import type { ListNotesRequest } from '@shared/notes/list-notes-request';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import { noteLimits } from '@shared/notes/note-limits';
import type { NoteLink } from '@shared/notes/note-link';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import { normalizeTags } from '@shared/notes/normalize-tags';
import type { TagCount } from '@shared/notes/tag-count';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';

import type { SqliteStatement } from '../storage/sqlite-statement';
import type { AttachmentStore } from './attachments/attachment-store';
import type { Clock } from './clock';
import { createNoteId } from './create-note-id';
import { NotesError } from './notes-error';
import type { NotesNotifier } from './notes-notifier';
import type { NoteRecord } from './storage/note-record';
import type { NoteStore } from './storage/note-store';
import type { NotebookStore } from './storage/notebook-store';
import type { RevisionStore } from './storage/revision-store';

/** How long typing goes on before the text it started from is kept as a revision. */
const revisionInterval: number = 10 * 60 * 1000;
const dayLength: number = 24 * 60 * 60 * 1000;

/**
 * Orbit's notes, for the windows and for agents. Every change runs one at a time, in order, so an
 * autosave and an agent's edit to the same note can never interleave between reading the note and
 * writing it: Orbit is the only writer, and this makes it a conflict-free one.
 */
export class NotesService {
  private queue: Promise<void> = Promise.resolve();
  /** When each note was last reported to agents as saved, so leaving an unchanged note says nothing. */
  private readonly reported: Map<NoteId, string> = new Map<NoteId, string>();

  public constructor(
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly revisions: RevisionStore,
    private readonly attachments: AttachmentStore,
    private readonly notifier: NotesNotifier,
    private readonly clock: Clock,
  ) {}

  public async listNotes(request: ListNotesRequest): Promise<ReadonlyArray<NoteSummary>> {
    return this.notes.list(request);
  }

  public async getNote(id: NoteId): Promise<Note | undefined> {
    return this.notes.get(id);
  }

  public async createNote(request: CreateNoteRequest): Promise<Note> {
    return this.serially(async (): Promise<Note> => {
      if (request.notebookId !== undefined) {
        await this.requireNotebook(request.notebookId);
      }
      const now: string = this.now();
      const record: NoteRecord = {
        id: createNoteId(),
        notebookId: request.notebookId,
        customTitle: request.title?.trim() ?? '',
        body: request.body ?? '',
        tags: normalizeTags(request.tags ?? []),
        isPinned: false,
        state: NoteState.Active,
        createdAt: now,
        updatedAt: now,
        trashedAt: undefined,
      };
      await this.notes.save(record);
      this.notifier.changed(record.id);
      return this.requireNote(record.id);
    });
  }

  public async updateNote(request: UpdateNoteRequest): Promise<Note> {
    return this.serially(async (): Promise<Note> => {
      const current: Note = await this.requireNote(request.id);
      if (request.notebookId !== undefined && request.notebookId !== current.notebookId) {
        await this.requireNotebook(request.notebookId);
      }
      const customTitle: string = request.title?.trim() ?? current.customTitle;
      const body: string = request.body ?? current.body;
      const tags: ReadonlyArray<string> = request.tags === undefined ? current.tags : normalizeTags(request.tags);
      const contentChanged: boolean = customTitle !== current.customTitle || body !== current.body;
      const tagsChanged: boolean = tags.join('\n') !== current.tags.join('\n');
      const changed: boolean =
        contentChanged ||
        tagsChanged ||
        (request.notebookId ?? current.notebookId) !== current.notebookId ||
        (request.isPinned ?? current.isPinned) !== current.isPinned;
      let note: Note = current;
      if (changed) {
        const now: string = this.now();
        const extra: ReadonlyArray<SqliteStatement> = contentChanged
          ? await this.revisionStatements(current, request.checkpoint === true, now)
          : [];
        await this.notes.save(
          {
            ...this.recordOf(current),
            customTitle,
            body,
            tags,
            notebookId: request.notebookId ?? current.notebookId,
            isPinned: request.isPinned ?? current.isPinned,
            updatedAt: contentChanged || tagsChanged ? now : current.updatedAt,
          },
          extra,
        );
        note = await this.requireNote(current.id);
        this.notifier.changed(note.id);
      }
      if (request.checkpoint === true) {
        this.reportSaved(note);
      }
      return note;
    });
  }

  public async setNoteState(id: NoteId, state: NoteState): Promise<Note> {
    return this.serially(async (): Promise<Note> => {
      const current: Note = await this.requireNote(id);
      if (current.state === state) {
        return current;
      }
      await this.notes.save({
        ...this.recordOf(current),
        state,
        trashedAt: state === NoteState.Trashed ? this.now() : undefined,
      });
      this.notifier.changed(id);
      return this.requireNote(id);
    });
  }

  /** Deletes a note for good, but only from the trash, so nothing is lost by one mistaken call. */
  public async deleteNote(id: NoteId): Promise<boolean> {
    return this.serially(async (): Promise<boolean> => {
      const current: Note | undefined = await this.notes.get(id);
      if (current?.state !== NoteState.Trashed) {
        return false;
      }
      await this.deleteForever([id]);
      return true;
    });
  }

  public async emptyTrash(): Promise<number> {
    return this.serially(async (): Promise<number> => this.deleteForever(await this.notes.trashedIds()));
  }

  /** Deletes notes that have been in the trash for longer than {@link noteLimits.trashDays}. */
  public async purgeExpired(): Promise<number> {
    return this.serially(async (): Promise<number> => {
      const cutoff: string = new Date(this.clock.now().getTime() - noteLimits.trashDays * dayLength).toISOString();
      return this.deleteForever(await this.notes.trashedIds(cutoff));
    });
  }

  public async listNotebooks(): Promise<ReadonlyArray<Notebook>> {
    return this.notebooks.list();
  }

  public async createNotebook(request: CreateNotebookRequest): Promise<Notebook> {
    return this.serially(async (): Promise<Notebook> => {
      if (request.parentId !== undefined) {
        await this.requireNotebook(request.parentId);
      }
      const notebook: Notebook = await this.notebooks.create(request.name, request.parentId, this.now());
      this.notifier.changed(undefined);
      return notebook;
    });
  }

  public async renameNotebook(id: NotebookId, name: string): Promise<Notebook> {
    return this.serially(async (): Promise<Notebook> => {
      await this.requireNotebook(id);
      await this.notebooks.rename(id, name, this.now());
      this.notifier.changed(undefined);
      return this.requireNotebook(id);
    });
  }

  /**
   * Deletes a notebook and its sections. Their notes go to the trash rather than with them, so
   * they can still be restored for 30 days.
   * @param id The notebook.
   * @returns Returns how many notes went to the trash.
   */
  public async deleteNotebook(id: NotebookId): Promise<number> {
    return this.serially(async (): Promise<number> => {
      await this.requireNotebook(id);
      const count: number = await this.notes.countInNotebook(id);
      const now: string = this.now();
      await this.notes.run([...this.notes.trashNotebookStatements(id, now), ...this.notebooks.deleteStatements(id)]);
      this.notifier.changed(undefined);
      return count;
    });
  }

  public async listTags(): Promise<ReadonlyArray<TagCount>> {
    return this.notes.tags();
  }

  public async listBacklinks(id: NoteId): Promise<ReadonlyArray<NoteSummary>> {
    const note: Note | undefined = await this.notes.get(id);
    return note === undefined ? [] : this.notes.backlinks(note);
  }

  public async suggestLinks(query: string, limit: number = 8): Promise<ReadonlyArray<NoteLink>> {
    return this.notes.suggest(query, limit);
  }

  public async findNote(title: string): Promise<Note | undefined> {
    return this.notes.findByTitle(title);
  }

  public async listRevisions(id: NoteId): Promise<ReadonlyArray<NoteRevision>> {
    return this.revisions.list(id);
  }

  public async getRevision(id: number): Promise<NoteRevisionDetail | undefined> {
    return this.revisions.get(id);
  }

  public async restoreRevision(noteId: NoteId, revisionId: number): Promise<Note> {
    return this.serially(async (): Promise<Note> => {
      const current: Note = await this.requireNote(noteId);
      const revision: NoteRevisionDetail | undefined = await this.revisions.get(revisionId);
      if (revision?.noteId !== noteId) {
        throw new NotesError('That revision is not one of this note.');
      }
      const now: string = this.now();
      await this.notes.save(
        { ...this.recordOf(current), customTitle: revision.customTitle, body: revision.body, updatedAt: now },
        this.revisions.keepStatements(current, now),
      );
      this.notifier.changed(noteId);
      const restored: Note = await this.requireNote(noteId);
      this.reportSaved(restored);
      return restored;
    });
  }

  public async addAttachment(request: AddAttachmentRequest): Promise<Attachment> {
    return this.attachments.addDataUrl(request.fileName, request.dataUrl);
  }

  public async readAttachment(id: AttachmentId): Promise<AttachmentData | undefined> {
    return this.attachments.read(id);
  }

  /**
   * Runs work in the queue of changes, for importers that write many notes at once.
   * @param work The work.
   * @returns Returns what the work answers.
   */
  public async serially<TResult>(work: () => Promise<TResult>): Promise<TResult> {
    const run: Promise<TResult> = this.queue.then(work, work);
    this.queue = run.then(
      (): void => undefined,
      (): void => undefined,
    );
    return run;
  }

  private async deleteForever(ids: ReadonlyArray<NoteId>): Promise<number> {
    if (ids.length === 0) {
      return 0;
    }
    await this.notes.run(ids.flatMap((id: NoteId): ReadonlyArray<SqliteStatement> => this.notes.deleteStatements(id)));
    for (const id of ids) {
      this.reported.delete(id);
    }
    await this.attachments.removeUnused();
    this.notifier.changed(undefined);
    return ids.length;
  }

  /**
   * The statements that keep the note's text before a change as a revision: when the user saved
   * or left the note, or when the newest revision is older than {@link revisionInterval}. That
   * keeps the start of each stretch of typing without a revision for every autosave.
   */
  private async revisionStatements(
    current: Note,
    isCheckpoint: boolean,
    now: string,
  ): Promise<ReadonlyArray<SqliteStatement>> {
    if (current.body.trim() === '' && current.customTitle === '') {
      return [];
    }
    const latest: NoteRevisionDetail | undefined = await this.revisions.latest(current.id);
    if (latest?.body === current.body && latest.customTitle === current.customTitle) {
      return [];
    }
    const isStale: boolean =
      latest === undefined || this.clock.now().getTime() - Date.parse(latest.createdAt) >= revisionInterval;
    return isCheckpoint || isStale ? this.revisions.keepStatements(current, now) : [];
  }

  private reportSaved(note: Note): void {
    if (this.reported.get(note.id) === note.updatedAt) {
      return;
    }
    this.reported.set(note.id, note.updatedAt);
    this.notifier.saved(note, this.now());
  }

  private recordOf(note: Note): NoteRecord {
    return {
      id: note.id,
      notebookId: note.notebookId,
      customTitle: note.customTitle,
      body: note.body,
      tags: note.tags,
      isPinned: note.isPinned,
      state: note.state,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      trashedAt: note.trashedAt,
    };
  }

  private async requireNote(id: NoteId): Promise<Note> {
    const note: Note | undefined = await this.notes.get(id);
    if (note === undefined) {
      throw new NotesError('There is no such note.');
    }
    return note;
  }

  private async requireNotebook(id: NotebookId): Promise<Notebook> {
    const notebook: Notebook | undefined = await this.notebooks.get(id);
    if (notebook === undefined) {
      throw new NotesError('There is no such notebook.');
    }
    return notebook;
  }

  private now(): string {
    return this.clock.now().toISOString();
  }
}
