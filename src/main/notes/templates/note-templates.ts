import type { CreateNoteRequest } from '@shared/notes/create-note-request';
import { fillTemplate } from '@shared/notes/fill-template';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { NotebookId } from '@shared/notes/notebook-id';

import type { Clock } from '../clock';
import { NotesError } from '../notes-error';
import type { NotesService } from '../notes-service';
import type { TemplateStore } from '../storage/template-store';

/**
 * Templates for new notes: any note can be kept as one, and a new note made from one has the
 * date and time filled in on this computer's clock.
 */
export class NoteTemplates {
  public constructor(
    private readonly templates: TemplateStore,
    private readonly service: NotesService,
    private readonly clock: Clock,
    private readonly locale?: string,
  ) {}

  public async list(): Promise<ReadonlyArray<NoteTemplate>> {
    return this.templates.list();
  }

  public async get(id: number): Promise<NoteTemplate | undefined> {
    return this.templates.get(id);
  }

  /**
   * Keeps a note's title, text and tags as a template, replacing the one of the same name.
   * @param noteId The note.
   * @param name The template's name.
   * @returns Returns the template.
   */
  public async save(noteId: NoteId, name: string): Promise<NoteTemplate> {
    const note: Note | undefined = await this.service.getNote(noteId);
    if (note === undefined) {
      throw new NotesError('There is no such note.');
    }
    return this.templates.save(name.trim(), note.customTitle, note.body, note.tags, this.clock.now().toISOString());
  }

  public async delete(id: number): Promise<boolean> {
    return this.templates.delete(id);
  }

  /**
   * Makes a new note from a template.
   * @param id The template.
   * @param notebookId The notebook to put it in, or none.
   * @returns Returns the note.
   */
  public async createFrom(id: number, notebookId: NotebookId | undefined): Promise<Note> {
    const template: NoteTemplate | undefined = await this.templates.get(id);
    if (template === undefined) {
      throw new NotesError('There is no such template.');
    }
    return this.service.createNote(this.requestOf(template, notebookId));
  }

  private requestOf(template: NoteTemplate, notebookId: NotebookId | undefined): CreateNoteRequest {
    const now: Date = this.clock.now();
    return {
      notebookId,
      title: fillTemplate(template.title, now, this.locale),
      body: fillTemplate(template.body, now, this.locale),
      tags: template.tags,
    };
  }
}
