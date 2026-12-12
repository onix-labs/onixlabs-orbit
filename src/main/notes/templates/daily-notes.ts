import { fillTemplate } from '@shared/notes/fill-template';
import { localDayOf } from '@shared/notes/local-day-of';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import { NoteState } from '@shared/notes/note-state';
import type { NoteTemplate } from '@shared/notes/note-template';

import type { Clock } from '../clock';
import type { NotesService } from '../notes-service';
import type { DailyNoteStore } from '../storage/daily-note-store';
import type { TemplateStore } from '../storage/template-store';
import type { NoteTemplates } from './note-templates';

/** What a daily note starts as when no template is chosen for it. */
const plainDailyNote: string = '# {{today}}\n\n';

/**
 * The daily note: one note a day, by this computer's clock, made the first time it is asked for
 * from the template chosen for it (or as a plain dated note), and the same note after that. A
 * daily note moved to the trash is replaced by a new one; one archived is still the day's note.
 */
export class DailyNotes {
  private opening: Promise<Note> | undefined = undefined;

  public constructor(
    private readonly days: DailyNoteStore,
    private readonly templates: TemplateStore,
    private readonly noteTemplates: NoteTemplates,
    private readonly service: NotesService,
    private readonly clock: Clock,
    private readonly locale?: string,
  ) {}

  /** Answers today's note, making it first if there is none yet. */
  public async today(): Promise<Note> {
    // Two windows asking at once get the one note.
    this.opening ??= this.findOrMake().finally((): void => {
      this.opening = undefined;
    });
    return this.opening;
  }

  /** Makes the daily note from this template from now on, or from none. */
  public async chooseTemplate(id: number | undefined): Promise<void> {
    await this.templates.setDaily(id);
  }

  private async findOrMake(): Promise<Note> {
    const now: Date = this.clock.now();
    const day: string = localDayOf(now);
    const known: NoteId | undefined = await this.days.noteOn(day);
    const existing: Note | undefined = known === undefined ? undefined : await this.service.getNote(known);
    if (existing !== undefined && existing.state !== NoteState.Trashed) {
      return existing;
    }
    const template: NoteTemplate | undefined = await this.templates.daily();
    const note: Note =
      template === undefined
        ? await this.service.createNote({ body: fillTemplate(plainDailyNote, now, this.locale) })
        : await this.noteTemplates.createFrom(template.id, undefined);
    await this.days.remember(day, note.id);
    return note;
  }
}
