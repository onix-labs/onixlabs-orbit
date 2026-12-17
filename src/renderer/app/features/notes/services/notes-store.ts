import type { LinksRenamed } from '@shared/notes/links-renamed';
import type { NoteLinkTarget } from '@shared/notes/note-link-target';
import { titleKey } from '@shared/notes/title-key';
import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { Attachment } from '@shared/notes/attachment';
import type { ExportResult } from '@shared/notes/export-result';
import type { ImportResult } from '@shared/notes/import-result';
import { ImportSource } from '@shared/notes/import-source';
import type { ListNotesRequest } from '@shared/notes/list-notes-request';
import type { Note } from '@shared/notes/note';
import { NoteExportFormat } from '@shared/notes/note-export-format';
import type { NoteId } from '@shared/notes/note-id';
import type { NoteLink } from '@shared/notes/note-link';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import type { NotesChanged } from '@shared/notes/notes-changed';
import type { TagCount } from '@shared/notes/tag-count';
import { toggleTask } from '@shared/notes/toggle-task';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';
import { PlatformName } from '@shared/models/platform-name';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { AttachmentImages } from './attachment-images';
import type { DraftPatch } from './draft-patch';
import { EditorMode } from './editor-mode';
import { NoteDraft } from './note-draft';
import type { NoteFilter } from './note-filter';
import type { NotebookNode } from './notebook-node';
import { readAsDataUrl } from './read-as-data-url';

const searchDelay: number = 200;
/** How many notes a page of the list holds; the main process answers at most 1,000 at once. */
const pageSize: number = 200;
const largestPage: number = 1000;
const everyday: NoteFilter = { scope: NoteScope.All, notebookId: undefined, tag: undefined };

/** Where the editor view chosen (Write, Split or Preview) is kept between launches. */
const modeKey: string = 'orbit.notes.editorMode';
const modeOrder: ReadonlyArray<EditorMode> = [EditorMode.Write, EditorMode.Split, EditorMode.Preview];

// The view chosen last time; Write when none was, or what was kept can't be read.
function readMode(): EditorMode {
  try {
    const kept: string | null = localStorage.getItem(modeKey);
    return modeOrder.find((mode: EditorMode): boolean => mode === kept) ?? EditorMode.Write;
  } catch {
    return EditorMode.Write;
  }
}

/**
 * The notes screen's state: the sidebar's notebooks, tags and pinned notes, the list as filtered,
 * searched and sorted, and the open note with its draft. The main process owns the notes; this
 * store mirrors them, refreshes when they change elsewhere, and makes sure the open note is saved
 * before another is opened or the screen goes.
 */
@Injectable()
export class NotesStore {
  public readonly notebooks: Signal<ReadonlyArray<Notebook>>;
  public readonly tags: Signal<ReadonlyArray<TagCount>>;
  public readonly pinned: Signal<ReadonlyArray<NoteSummary>>;
  public readonly notes: Signal<ReadonlyArray<NoteSummary>>;
  public readonly filter: Signal<NoteFilter>;
  public readonly query: Signal<string>;
  public readonly sort: Signal<NoteSort>;
  public readonly current: Signal<Note | undefined>;
  public readonly draft: Signal<NoteDraft | undefined>;
  public readonly backlinks: Signal<ReadonlyArray<NoteSummary>>;
  public readonly isLoaded: Signal<boolean>;
  /**
   * Whether another note is on its way in. The editor takes no typing meanwhile: it still shows the
   * note being left, which has already been saved and is about to go.
   */
  public readonly isOpening: Signal<boolean>;
  public readonly templates: Signal<ReadonlyArray<NoteTemplate>>;
  /** Whether Orbit runs on a Mac, where Apple Notes can be imported. */
  public readonly isMac: Signal<boolean>;
  /** How the editor shows a note: Write unless another view was chosen, which is kept for next time. */
  public readonly mode: Signal<EditorMode>;
  public readonly isFocused: WritableSignal<boolean> = signal<boolean>(false);

  public readonly notebookTree: Signal<ReadonlyArray<NotebookNode>> = computed<ReadonlyArray<NotebookNode>>(
    (): ReadonlyArray<NotebookNode> => this.treeOf(this.allNotebooks()),
  );
  public readonly heading: Signal<string> = computed<string>((): string => this.headingOf(this.currentFilter()));
  public readonly isReadOnly: Signal<boolean> = computed<boolean>(
    (): boolean => this.openNote()?.state === NoteState.Trashed,
  );

  private readonly allNotebooks: WritableSignal<ReadonlyArray<Notebook>> = signal<ReadonlyArray<Notebook>>([]);
  private readonly allTags: WritableSignal<ReadonlyArray<TagCount>> = signal<ReadonlyArray<TagCount>>([]);
  private readonly pinnedNotes: WritableSignal<ReadonlyArray<NoteSummary>> = signal<ReadonlyArray<NoteSummary>>([]);
  private readonly listed: WritableSignal<ReadonlyArray<NoteSummary>> = signal<ReadonlyArray<NoteSummary>>([]);
  private readonly currentFilter: WritableSignal<NoteFilter> = signal<NoteFilter>(everyday);
  private readonly currentQuery: WritableSignal<string> = signal<string>('');
  private readonly currentSort: WritableSignal<NoteSort> = signal<NoteSort>(NoteSort.Updated);
  private readonly openNote: WritableSignal<Note | undefined> = signal<Note | undefined>(undefined);
  private readonly openDraft: WritableSignal<NoteDraft | undefined> = signal<NoteDraft | undefined>(undefined);
  private readonly linksHere: WritableSignal<ReadonlyArray<NoteSummary>> = signal<ReadonlyArray<NoteSummary>>([]);
  private readonly loaded: WritableSignal<boolean> = signal<boolean>(false);
  private readonly openings: WritableSignal<number> = signal<number>(0);
  private readonly onMac: WritableSignal<boolean> = signal<boolean>(false);
  private readonly chosenMode: WritableSignal<EditorMode> = signal<EditorMode>(readMode());
  private readonly allTemplates: WritableSignal<ReadonlyArray<NoteTemplate>> = signal<ReadonlyArray<NoteTemplate>>([]);
  private unsubscribe: Unsubscribe | undefined = undefined;
  private searchTimer: ReturnType<typeof setTimeout> | undefined = undefined;
  private listRequest: number = 0;
  private hasMore: boolean = false;
  private loadingMore: Promise<void> | undefined = undefined;
  private unsubscribeRenames: Unsubscribe | undefined = undefined;
  /** The notes `[[links]]` in the open note were chosen to point at, by title key. */
  private readonly chosenLinks: Map<string, NoteLinkTarget> = new Map<string, NoteLinkTarget>();
  private resumeId: NoteId | undefined = undefined;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly images: AttachmentImages,
    private readonly toasts: PebbleToasts,
  ) {
    this.notebooks = this.allNotebooks.asReadonly();
    this.tags = this.allTags.asReadonly();
    this.pinned = this.pinnedNotes.asReadonly();
    this.notes = this.listed.asReadonly();
    this.filter = this.currentFilter.asReadonly();
    this.query = this.currentQuery.asReadonly();
    this.sort = this.currentSort.asReadonly();
    this.current = this.openNote.asReadonly();
    this.draft = this.openDraft.asReadonly();
    this.backlinks = this.linksHere.asReadonly();
    this.isLoaded = this.loaded.asReadonly();
    this.isOpening = computed<boolean>((): boolean => this.openings() > 0);
    this.templates = this.allTemplates.asReadonly();
    this.isMac = this.onMac.asReadonly();
    this.mode = this.chosenMode.asReadonly();
  }

  /**
   * Shows the note in a view; kept for next time.
   * @param mode Write, Split or Preview.
   */
  public setMode(mode: EditorMode): void {
    this.chosenMode.set(mode);
    try {
      localStorage.setItem(modeKey, mode);
    } catch {
      // Kept for this run only.
    }
  }

  public async start(): Promise<void> {
    if (this.unsubscribe !== undefined) {
      return;
    }
    this.unsubscribe = this.bridge.notes.onChanged((change: NotesChanged): void => {
      void this.changedElsewhere(change);
    });
    this.unsubscribeRenames = this.bridge.notes.onLinksRenamed((renamed: LinksRenamed): void => {
      this.offerUndoRename(renamed);
    });
    await Promise.all([this.refresh(), this.loadTemplates(), this.loadPlatform()]);
    this.loaded.set(true);
    const resume: NoteId | undefined = this.resumeId ?? this.listed()[0]?.id;
    this.resumeId = undefined;
    if (resume !== undefined && this.openNote() === undefined) {
      await this.open(resume);
    }
  }

  /** Saves the open note as a checkpoint and stops listening, when the screen goes. */
  public async stop(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.unsubscribeRenames?.();
    this.unsubscribeRenames = undefined;
    clearTimeout(this.searchTimer);
    const open: NoteId | undefined = this.openNote()?.id;
    await this.leave();
    this.close();
    // Coming back to notes opens the same note again.
    this.resumeId = open;
  }

  public async refresh(): Promise<void> {
    await Promise.all([this.loadSidebar(), this.loadNotes()]);
  }

  public async choose(filter: NoteFilter): Promise<void> {
    this.currentFilter.set(filter);
    await this.loadNotes();
  }

  public async chooseScope(scope: NoteScope): Promise<void> {
    await this.choose({ scope, notebookId: undefined, tag: undefined });
  }

  public async chooseNotebook(notebookId: NotebookId): Promise<void> {
    await this.choose({ scope: NoteScope.All, notebookId, tag: undefined });
  }

  public async chooseTag(tag: string): Promise<void> {
    await this.choose({ scope: NoteScope.All, notebookId: undefined, tag });
  }

  /** Searches as the user types, once they pause. */
  public search(query: string): void {
    this.currentQuery.set(query);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout((): void => {
      void this.loadNotes();
    }, searchDelay);
  }

  public async setSort(sort: NoteSort): Promise<void> {
    this.currentSort.set(sort);
    await this.loadNotes();
  }

  /**
   * Loads the list from the top: the first page, or as many pages as were showing, so a change
   * made elsewhere never scrolls the user back to the start.
   */
  public async loadNotes(): Promise<void> {
    const ticket: number = ++this.listRequest;
    const wanted: number = Math.max(pageSize, Math.ceil(this.listed().length / pageSize) * pageSize);
    const notes: Array<NoteSummary> = [];
    let isFull: boolean = true;
    while (isFull && notes.length < wanted) {
      const limit: number = Math.min(largestPage, wanted - notes.length);
      const page: ReadonlyArray<NoteSummary> = await this.bridge.notes.listNotes({
        ...this.listRequestOf(),
        limit,
        offset: notes.length,
      });
      notes.push(...page);
      isFull = page.length === limit;
    }
    // A slower, older search must not replace the answer to a newer one.
    if (ticket === this.listRequest) {
      this.hasMore = isFull;
      this.listed.set(notes);
    }
  }

  /** Loads the next page of the list, once the user has scrolled near its end. */
  public async loadMore(): Promise<void> {
    if (!this.hasMore || this.loadingMore !== undefined) {
      return;
    }
    const ticket: number = this.listRequest;
    const shown: ReadonlyArray<NoteSummary> = this.listed();
    this.loadingMore = this.bridge.notes
      .listNotes({ ...this.listRequestOf(), limit: pageSize, offset: shown.length })
      .then((page: ReadonlyArray<NoteSummary>): void => {
        if (ticket !== this.listRequest) {
          return;
        }
        const known: ReadonlySet<NoteId> = new Set<NoteId>(shown.map((note: NoteSummary): NoteId => note.id));
        this.hasMore = page.length === pageSize;
        this.listed.set([...shown, ...page.filter((note: NoteSummary): boolean => !known.has(note.id))]);
      })
      .finally((): void => {
        this.loadingMore = undefined;
      });
    await this.loadingMore;
  }

  /**
   * Remembers which note a `[[link]]` was chosen to point at, where two share a title, so the
   * link keeps to that one.
   */
  public chooseLink(link: NoteLink): void {
    this.chosenLinks.set(titleKey(link.title), { title: link.title, noteId: link.id });
  }

  public async open(id: NoteId): Promise<void> {
    if (this.openNote()?.id === id) {
      return;
    }
    await this.whileOpening(async (): Promise<void> => {
      await this.leave();
      const note: Note | undefined = await this.bridge.notes.getNote({ id });
      if (note === undefined) {
        this.toasts.show('That note no longer exists.', Intent.Warning);
        return;
      }
      this.show(note);
    });
  }

  public async create(): Promise<void> {
    const filter: NoteFilter = this.currentFilter();
    if (filter.scope !== NoteScope.All) {
      this.currentFilter.set(everyday);
    }
    await this.whileOpening(async (): Promise<void> => {
      await this.leave();
      const note: Note = await this.bridge.notes.createNote({
        notebookId: filter.notebookId,
        tags: filter.tag === undefined ? [] : [filter.tag],
      });
      this.show(note);
    });
    await this.loadNotes();
  }

  /** Starts a new note from a template, in the notebook being shown. */
  public async createFromTemplate(templateId: number): Promise<void> {
    const filter: NoteFilter = this.currentFilter();
    if (filter.scope !== NoteScope.All || filter.tag !== undefined) {
      this.currentFilter.set(everyday);
    }
    await this.whileOpening(async (): Promise<void> => {
      await this.leave();
      try {
        const note: Note = await this.bridge.notes.createFromTemplate({ templateId, notebookId: filter.notebookId });
        this.show(note);
      } catch {
        this.toasts.show('That template no longer exists.', Intent.Warning);
        await this.loadTemplates();
      }
    });
    await this.loadNotes();
  }

  /** Keeps the open note, as it is now, as a template of this name. */
  public async saveAsTemplate(name: string): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.openDraft()?.flush(false);
    const template: NoteTemplate = await this.bridge.notes.saveTemplate({ noteId: note.id, name });
    this.toasts.show(`Saved “${template.name}” as a template.`, Intent.Success);
    await this.loadTemplates();
  }

  /** Opens today's daily note, made from its template if there is none yet. */
  public async openToday(): Promise<void> {
    await this.whileOpening(async (): Promise<void> => {
      await this.leave();
      const note: Note = await this.bridge.notes.openDailyNote();
      if (this.openNote()?.id !== note.id) {
        this.show(note);
      }
    });
    await this.refresh();
  }

  /** Makes daily notes from this template from now on, or from none. */
  public async setDailyTemplate(id: number | undefined): Promise<void> {
    await this.bridge.notes.setDailyTemplate({ id });
    await this.loadTemplates();
  }

  public async deleteTemplate(id: number): Promise<void> {
    await this.bridge.notes.deleteTemplate({ id });
    await this.loadTemplates();
  }

  public async loadTemplates(): Promise<void> {
    this.allTemplates.set(await this.bridge.notes.listTemplates());
  }

  public edit(patch: DraftPatch): void {
    if (!this.isReadOnly()) {
      this.openDraft()?.edit(patch);
    }
  }

  /** Saves now, as a checkpoint (⌘S). */
  public async save(): Promise<void> {
    await this.openDraft()?.flush(true);
  }

  public toggleTask(index: number): void {
    const draft: NoteDraft | undefined = this.openDraft();
    if (draft !== undefined) {
      this.edit({ body: toggleTask(draft.body(), index) });
    }
  }

  public async togglePin(): Promise<void> {
    await this.change({ isPinned: !(this.openNote()?.isPinned ?? false) });
  }

  public async moveTo(notebookId: NotebookId): Promise<void> {
    await this.change({ notebookId });
  }

  public async setState(state: NoteState): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.openDraft()?.flush(false);
    const changed: Note = await this.bridge.notes.setNoteState({ id: note.id, state });
    this.openNote.set(changed);
    if (state === NoteState.Trashed) {
      this.toasts.show('Moved the note to the trash.', Intent.Neutral, {
        label: 'Undo',
        run: (): void => {
          void this.restore(note.id, note.state);
        },
      });
    }
    await this.refresh();
  }

  public async deleteForever(): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.bridge.notes.deleteNote({ id: note.id });
    this.close();
    await this.refresh();
  }

  public async emptyTrash(): Promise<void> {
    const count: number = await this.bridge.notes.emptyTrash();
    if (this.openNote()?.state === NoteState.Trashed) {
      this.close();
    }
    this.toasts.show(count === 1 ? 'Deleted 1 note for good.' : `Deleted ${String(count)} notes for good.`);
    await this.refresh();
  }

  /** Opens the note a `[[link]]` names, or creates it when there is none yet. */
  public async openLink(title: string): Promise<void> {
    const found: Note | undefined = await this.bridge.notes.findNote({ title, fromNoteId: this.openNote()?.id });
    if (found !== undefined) {
      await this.open(found.id);
      return;
    }
    await this.whileOpening(async (): Promise<void> => {
      await this.leave();
      const note: Note = await this.bridge.notes.createNote({
        body: `# ${title}\n\n`,
        notebookId: this.openNote()?.notebookId ?? this.currentFilter().notebookId,
      });
      this.show(note);
    });
    this.toasts.show(`Created "${title}".`, Intent.Success);
    await this.refresh();
  }

  public async suggestLinks(query: string): Promise<ReadonlyArray<NoteLink>> {
    const links: ReadonlyArray<NoteLink> = await this.bridge.notes.suggestLinks({ query, limit: 8 });
    return links.filter((link: NoteLink): boolean => link.id !== this.openNote()?.id);
  }

  /**
   * Keeps an image with the notes, such as one pasted or dropped into the editor.
   * @param file The image.
   * @returns Returns the Markdown that shows it.
   */
  public async attachImage(file: Blob, name: string): Promise<string> {
    const dataUrl: string = await readAsDataUrl(file);
    const attachment: Attachment = await this.bridge.notes.addAttachment({ fileName: name, dataUrl });
    this.images.remember(attachment.id, dataUrl);
    const description: string = name.replace(/\.[^.]+$/, '').replace(/[[\]]/g, '');
    return `![${description}](attachment:${attachment.id})`;
  }

  public async createNotebook(name: string, parentId: NotebookId | undefined): Promise<void> {
    const notebook: Notebook = await this.bridge.notes.createNotebook({ name, parentId });
    await this.loadSidebar();
    await this.chooseNotebook(notebook.id);
  }

  public async renameNotebook(id: NotebookId, name: string): Promise<void> {
    await this.bridge.notes.renameNotebook({ id, name });
    await this.loadSidebar();
  }

  public async deleteNotebook(id: NotebookId): Promise<void> {
    await this.openDraft()?.flush(false);
    const moved: number = await this.bridge.notes.deleteNotebook({ id });
    if (this.currentFilter().notebookId === id) {
      this.currentFilter.set(everyday);
    }
    this.toasts.show(
      moved === 0 ? 'Deleted the notebook.' : `Deleted the notebook and moved its ${String(moved)} notes to the trash.`,
    );
    const open: Note | undefined = this.openNote();
    if (open !== undefined) {
      const reloaded: Note | undefined = await this.bridge.notes.getNote({ id: open.id });
      if (reloaded !== undefined) {
        this.openNote.set(reloaded);
      }
    }
    await this.refresh();
  }

  public async importNotes(source: ImportSource): Promise<void> {
    try {
      const result: ImportResult | undefined = await this.bridge.notes.importNotes({ source });
      if (result === undefined) {
        return;
      }
      const skipped: string =
        result.skipped.length === 0
          ? ''
          : result.skipped.length === 1
            ? ' 1 thing was left out.'
            : ` ${String(result.skipped.length)} things were left out.`;
      this.toasts.show(
        `Imported ${String(result.notes)} notes into ${String(result.notebooks)} notebooks.${skipped}`,
        Intent.Success,
      );
      await this.refresh();
    } catch {
      this.toasts.show(
        source === ImportSource.AppleNotes
          ? 'Apple Notes could not be read. If macOS asked, allow Orbit to control Notes in System Settings › Privacy & Security › Automation, then try again.'
          : 'Those notes could not be imported.',
        Intent.Danger,
      );
    }
  }

  public async exportNotes(notebookId: NotebookId | undefined): Promise<void> {
    await this.openDraft()?.flush(false);
    try {
      const result: ExportResult | undefined = await this.bridge.notes.exportNotes({ notebookId });
      if (result !== undefined) {
        this.toasts.show(`Exported ${String(result.notes)} notes.`, Intent.Success);
      }
    } catch {
      this.toasts.show('The notes could not be exported.', Intent.Danger);
    }
  }

  public async exportNote(format: NoteExportFormat): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.openDraft()?.flush(false);
    try {
      const result: ExportResult | undefined = await this.bridge.notes.exportNote({ id: note.id, format });
      if (result !== undefined) {
        this.toasts.show(
          format === NoteExportFormat.Pdf ? 'Saved the note as a PDF.' : 'Exported the note.',
          Intent.Success,
        );
      }
    } catch {
      this.toasts.show('The note could not be exported.', Intent.Danger);
    }
  }

  /** Opens the system's print dialog for the open note, as it is now. */
  public async printNote(): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.openDraft()?.flush(false);
    try {
      await this.bridge.notes.printNote({ id: note.id });
    } catch {
      this.toasts.show('The note could not be printed.', Intent.Danger);
    }
  }

  public async revisions(): Promise<ReadonlyArray<NoteRevision>> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return [];
    }
    await this.openDraft()?.flush(true);
    return this.bridge.notes.listRevisions({ id: note.id });
  }

  public async revision(id: number): Promise<NoteRevisionDetail | undefined> {
    return this.bridge.notes.getRevision({ id });
  }

  public async restoreRevision(revisionId: number): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.openDraft()?.flush(false);
    const restored: Note = await this.bridge.notes.restoreRevision({ noteId: note.id, revisionId });
    this.show(restored);
    this.toasts.show('Restored the earlier version.', Intent.Success);
    await this.refresh();
  }

  private async loadPlatform(): Promise<void> {
    this.onMac.set((await this.bridge.app.getInfo()).platform === PlatformName.Mac);
  }

  private async restore(id: NoteId, state: NoteState): Promise<void> {
    const restored: Note = await this.bridge.notes.setNoteState({ id, state });
    if (this.openNote()?.id === id) {
      this.openNote.set(restored);
    }
    await this.refresh();
  }

  private async change(request: Omit<UpdateNoteRequest, 'id'>): Promise<void> {
    const note: Note | undefined = this.openNote();
    if (note === undefined) {
      return;
    }
    await this.openDraft()?.flush(false);
    const changed: Note = await this.bridge.notes.updateNote({ ...request, id: note.id });
    this.openNote.set(changed);
    await this.refresh();
  }

  private listRequestOf(): ListNotesRequest {
    const filter: NoteFilter = this.currentFilter();
    const query: string = this.currentQuery().trim();
    return {
      scope: filter.scope,
      sort: this.currentSort(),
      notebookId: filter.notebookId,
      tag: filter.tag,
      query: query === '' ? undefined : query,
    };
  }

  /** Says how many notes a rename's links changed in, with an Undo that puts it all back. */
  private offerUndoRename(renamed: LinksRenamed): void {
    const notes: string = renamed.notes === 1 ? '1 note' : `${String(renamed.notes)} notes`;
    this.toasts.show(`Updated the links to “${renamed.to}” in ${notes}.`, Intent.Success, {
      label: 'Undo',
      run: (): void => {
        void this.undoRename(renamed);
      },
    });
  }

  // The open note may be the one renamed or one whose links change: it is saved first, and shown
  // again as the undo left it.
  private async undoRename(renamed: LinksRenamed): Promise<void> {
    await this.openDraft()?.flush(false);
    const restored: number = await this.bridge.notes.undoLinksRenamed({ renameId: renamed.renameId });
    const open: Note | undefined = this.openNote();
    if (open !== undefined) {
      const note: Note | undefined = await this.bridge.notes.getNote({ id: open.id });
      if (note !== undefined && note.updatedAt !== open.updatedAt) {
        this.openDraft()?.reset(note);
        this.openNote.set(note);
      }
    }
    this.toasts.show(`Put “${renamed.from}” back, and its links in ${String(restored)} notes.`, Intent.Neutral);
    await this.refresh();
  }

  /** Holds the editor still while another note is on its way in, so no typing goes to the one leaving. */
  private async whileOpening(work: () => Promise<void>): Promise<void> {
    this.openings.update((count: number): number => count + 1);
    try {
      await work();
    } finally {
      this.openings.update((count: number): number => count - 1);
    }
  }

  private show(note: Note): void {
    const previous: NoteDraft | undefined = this.openDraft();
    if (previous !== undefined) {
      void this.letGo(previous);
    }
    this.chosenLinks.clear();
    const draft: NoteDraft = new NoteDraft(
      note,
      async (request: UpdateNoteRequest): Promise<Note> =>
        this.bridge.notes.updateNote(
          this.chosenLinks.size === 0 ? request : { ...request, linkTargets: [...this.chosenLinks.values()] },
        ),
      (saved: Note): void => {
        this.saved(saved);
      },
    );
    this.openDraft.set(draft);
    this.openNote.set(note);
    void this.loadBacklinks(note.id);
  }

  // A draft edited after it was left (between the user opening another note and that note arriving)
  // keeps those edits: they are saved before it goes.
  private async letGo(draft: NoteDraft): Promise<void> {
    if (draft.isDirty) {
      await draft.flush(false);
    }
    draft.dispose();
  }

  /** Saves the open note as a checkpoint before another is opened (which lets the draft go). */
  private async leave(): Promise<void> {
    const draft: NoteDraft | undefined = this.openDraft();
    if (draft === undefined) {
      return;
    }
    await draft.flush(true);
  }

  private close(): void {
    this.openDraft()?.dispose();
    this.openDraft.set(undefined);
    this.openNote.set(undefined);
    this.linksHere.set([]);
  }

  private saved(note: Note): void {
    if (this.openNote()?.id === note.id) {
      this.openNote.set(note);
    }
    this.listed.update((notes: ReadonlyArray<NoteSummary>): ReadonlyArray<NoteSummary> =>
      notes.map((each: NoteSummary): NoteSummary =>
        each.id === note.id ? { ...each, ...this.summaryOf(note) } : each,
      ),
    );
  }

  private async changedElsewhere(change: NotesChanged): Promise<void> {
    const open: Note | undefined = this.openNote();
    const draft: NoteDraft | undefined = this.openDraft();
    // A change to no note in particular (a rename's links, an import) may touch the open one too.
    const mayTouch: boolean = change.noteId === undefined || change.noteId === open?.id;
    if (open !== undefined && mayTouch && draft !== undefined && !draft.isDirty) {
      const latest: Note | undefined = await this.bridge.notes.getNote({ id: open.id });
      if (latest !== undefined && latest.updatedAt !== this.openNote()?.updatedAt) {
        draft.reset(latest);
        this.openNote.set(latest);
      }
    }
    await this.refresh();
  }

  private async loadSidebar(): Promise<void> {
    const [notebooks, tags, pinned]: [ReadonlyArray<Notebook>, ReadonlyArray<TagCount>, ReadonlyArray<NoteSummary>] =
      await Promise.all([
        this.bridge.notes.listNotebooks(),
        this.bridge.notes.listTags(),
        this.bridge.notes.listNotes({ scope: NoteScope.Pinned, sort: NoteSort.Title }),
      ]);
    this.allNotebooks.set(notebooks);
    this.allTags.set(tags);
    this.pinnedNotes.set(pinned);
  }

  private async loadBacklinks(id: NoteId): Promise<void> {
    const links: ReadonlyArray<NoteSummary> = await this.bridge.notes.listBacklinks({ id });
    if (this.openNote()?.id === id) {
      this.linksHere.set(links);
    }
  }

  private treeOf(notebooks: ReadonlyArray<Notebook>): ReadonlyArray<NotebookNode> {
    const ids: ReadonlySet<NotebookId> = new Set<NotebookId>(
      notebooks.map((notebook: Notebook): NotebookId => notebook.id),
    );
    const nodes: Array<NotebookNode> = [];
    const visit: (parentId: NotebookId | undefined, depth: number) => void = (
      parentId: NotebookId | undefined,
      depth: number,
    ): void => {
      for (const notebook of notebooks) {
        const parent: NotebookId | undefined =
          notebook.parentId !== undefined && ids.has(notebook.parentId) ? notebook.parentId : undefined;
        if (parent === parentId && depth < 8) {
          nodes.push({ notebook, depth });
          visit(notebook.id, depth + 1);
        }
      }
    };
    visit(undefined, 0);
    return nodes;
  }

  private headingOf(filter: NoteFilter): string {
    if (filter.tag !== undefined) {
      return `#${filter.tag}`;
    }
    if (filter.notebookId !== undefined) {
      return (
        this.allNotebooks().find((notebook: Notebook): boolean => notebook.id === filter.notebookId)?.name ?? 'Notebook'
      );
    }
    switch (filter.scope) {
      case NoteScope.All:
        return 'All notes';
      case NoteScope.Pinned:
        return 'Pinned';
      case NoteScope.Archived:
        return 'Archive';
      case NoteScope.Trash:
        return 'Trash';
    }
  }

  private summaryOf(note: Note): NoteSummary {
    return {
      id: note.id,
      notebookId: note.notebookId,
      title: note.title,
      preview: note.preview,
      tags: note.tags,
      isPinned: note.isPinned,
      state: note.state,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      trashedAt: note.trashedAt,
      wordCount: note.wordCount,
    };
  }
}
