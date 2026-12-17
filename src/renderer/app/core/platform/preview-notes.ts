import type { LinksRenamed } from '@shared/notes/links-renamed';
import type { LinksRenamedListener } from '@shared/notes/links-renamed-listener';
import type { UndoLinksRenamedRequest } from '@shared/notes/undo-links-renamed-request';
import type { NotesApi } from '@shared/ipc/notes-api';
import type { NotesMirrorStatus } from '@shared/notes/notes-mirror-status';
import type { NotesMirrorStatusListener } from '@shared/notes/notes-mirror-status-listener';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AddAttachmentRequest } from '@shared/notes/add-attachment-request';
import type { AddFileAttachmentRequest } from '@shared/notes/add-file-attachment-request';
import type { AttachmentUsage } from '@shared/notes/attachment-usage';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import type { NotePdf } from '@shared/notes/note-pdf';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';
import type { OpenNoteAttachmentRequest } from '@shared/notes/open-note-attachment-request';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { AttachmentRequest } from '@shared/notes/attachment-request';
import { countWords } from '@shared/notes/count-words';
import type { CreateFromTemplateRequest } from '@shared/notes/create-from-template-request';
import type { CreateNoteRequest } from '@shared/notes/create-note-request';
import type { DailyTemplateRequest } from '@shared/notes/daily-template-request';
import { fillTemplate } from '@shared/notes/fill-template';
import type { CreateNotebookRequest } from '@shared/notes/create-notebook-request';
import { deriveTitle } from '@shared/notes/derive-title';
import type { ExportNoteRequest } from '@shared/notes/export-note-request';
import type { ExportNotesRequest } from '@shared/notes/export-notes-request';
import type { ExportResult } from '@shared/notes/export-result';
import { extractWikiLinks } from '@shared/notes/extract-wiki-links';
import type { FindNoteRequest } from '@shared/notes/find-note-request';
import type { ImportNotesRequest } from '@shared/notes/import-notes-request';
import type { ImportResult } from '@shared/notes/import-result';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { isNoteId } from '@shared/notes/is-note-id';
import { isNotebookId } from '@shared/notes/is-notebook-id';
import type { ListNotesRequest } from '@shared/notes/list-notes-request';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import type { NoteLink } from '@shared/notes/note-link';
import type { NoteRequest } from '@shared/notes/note-request';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { SaveTemplateRequest } from '@shared/notes/save-template-request';
import type { TemplateRequest } from '@shared/notes/template-request';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import type { NotebookRequest } from '@shared/notes/notebook-request';
import type { NotesChanged } from '@shared/notes/notes-changed';
import type { NotesChangedListener } from '@shared/notes/notes-changed-listener';
import { normalizeTags } from '@shared/notes/normalize-tags';
import { plainTextOf } from '@shared/notes/plain-text-of';
import { previewOf } from '@shared/notes/preview-of';
import type { RenameNotebookRequest } from '@shared/notes/rename-notebook-request';
import type { RestoreRevisionRequest } from '@shared/notes/restore-revision-request';
import type { RevisionRequest } from '@shared/notes/revision-request';
import type { SetNoteStateRequest } from '@shared/notes/set-note-state-request';
import type { SuggestLinksRequest } from '@shared/notes/suggest-links-request';
import type { TagCount } from '@shared/notes/tag-count';
import { titleKey } from '@shared/notes/title-key';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';

/**
 * In-memory notes for {@link PreviewOrbitBridge}, with a few sample notebooks and notes, so the
 * notes screens work in tests and in a plain browser. Search is a plain match rather than the
 * main process's full-text index; import and export need the main process and do nothing here.
 */
export class PreviewNotes implements NotesApi {
  public readonly requests: Array<string> = [];
  /** What the file chooser "chooses", for tests. */
  public toChoose: ReadonlyArray<AddFileAttachmentRequest> = [];
  /** Files opened in their default app, and PDFs previewed, for tests. */
  public readonly opened: Array<AttachmentId> = [];
  public readonly previewed: Array<AttachmentId> = [];

  private readonly notes: Map<NoteId, Note> = new Map<NoteId, Note>();
  private readonly notebooks: Map<NotebookId, Notebook> = new Map<NotebookId, Notebook>();
  private readonly revisions: Array<NoteRevisionDetail> = [];
  private readonly templates: Map<number, NoteTemplate> = new Map<number, NoteTemplate>([
    [
      1,
      {
        id: 1,
        name: 'Daily log',
        title: '',
        body: '# {{today}}\n\n## Plan\n\n- [ ] \n\n## Notes\n\n## Done\n',
        tags: ['daily'],
        isDaily: true,
        updatedAt: '2026-11-20T09:00:00.000Z',
      },
    ],
    [
      2,
      {
        id: 2,
        name: 'Meeting notes',
        title: '',
        body: '# Meeting: {{today}}\n\n## Agenda\n\n- \n\n## Actions\n\n- [ ] \n',
        tags: ['meeting'],
        isDaily: false,
        updatedAt: '2026-11-20T09:00:00.000Z',
      },
    ],
  ]);
  private readonly images: Map<AttachmentId, AttachmentData> = new Map<AttachmentId, AttachmentData>();
  private readonly files: Map<AttachmentId, Attachment> = new Map<AttachmentId, Attachment>();
  private readonly pdfs: Map<AttachmentId, Uint8Array> = new Map<AttachmentId, Uint8Array>();
  private readonly listeners: Set<NotesChangedListener> = new Set<NotesChangedListener>();
  private readonly mirrorListeners: Set<NotesMirrorStatusListener> = new Set<NotesMirrorStatusListener>();
  private readonly renameListeners: Set<LinksRenamedListener> = new Set<LinksRenamedListener>();
  private mirror: NotesMirrorStatus = { folder: undefined, lastSyncedAt: undefined, lastError: undefined, notes: 0 };
  private clock: number = Date.parse('2026-11-20T09:00:00.000Z');
  private nextRevision: number = 1;
  private daily: NoteId | undefined = undefined;

  public constructor(withSamples: boolean = true) {
    if (withSamples) {
      this.addSamples();
    }
  }

  public async listNotes(request: ListNotesRequest): Promise<ReadonlyArray<NoteSummary>> {
    const query: string = request.query?.trim().toLowerCase() ?? '';
    const notebooks: ReadonlySet<NotebookId> | undefined =
      request.notebookId === undefined ? undefined : this.subtree(request.notebookId);
    const matches: Array<Note> = [...this.notes.values()].filter(
      (note: Note): boolean =>
        this.inScope(note, request.scope) &&
        (notebooks === undefined || (note.notebookId !== undefined && notebooks.has(note.notebookId))) &&
        (request.tag === undefined || request.tag === '' || note.tags.includes(request.tag)) &&
        (query === '' ||
          `${note.title}\n${plainTextOf(note.body)}\n${note.tags.join(' ')}`.toLowerCase().includes(query)),
    );
    matches.sort((left: Note, right: Note): number => this.compare(left, right, request));
    return Promise.resolve(
      matches
        .slice(request.offset ?? 0, (request.offset ?? 0) + (request.limit ?? 500))
        .map((note: Note): NoteSummary => this.summaryOf(note)),
    );
  }

  public async getNote(request: NoteRequest): Promise<Note | undefined> {
    return Promise.resolve(this.notes.get(request.id));
  }

  public async createNote(request: CreateNoteRequest): Promise<Note> {
    this.requests.push('createNote');
    const now: string = this.tick();
    const note: Note = this.build({
      id: this.newNoteId(),
      notebookId: request.notebookId,
      customTitle: request.title?.trim() ?? '',
      body: request.body ?? '',
      tags: normalizeTags(request.tags ?? []),
      isPinned: false,
      state: NoteState.Active,
      createdAt: now,
      updatedAt: now,
      trashedAt: undefined,
    });
    this.notes.set(note.id, note);
    this.changed(note.id);
    return Promise.resolve(note);
  }

  public async updateNote(request: UpdateNoteRequest): Promise<Note> {
    this.requests.push(request.checkpoint === true ? 'updateNote:checkpoint' : 'updateNote');
    const current: Note = this.require(request.id);
    const customTitle: string = request.title?.trim() ?? current.customTitle;
    const body: string = request.body ?? current.body;
    const contentChanged: boolean = customTitle !== current.customTitle || body !== current.body;
    if (contentChanged && request.checkpoint === true) {
      this.keepRevision(current);
    }
    const note: Note = this.build({
      ...current,
      customTitle,
      body,
      tags: request.tags === undefined ? current.tags : normalizeTags(request.tags),
      notebookId: request.notebookId ?? current.notebookId,
      isPinned: request.isPinned ?? current.isPinned,
      updatedAt: contentChanged || request.tags !== undefined ? this.tick() : current.updatedAt,
    });
    this.notes.set(note.id, note);
    this.changed(note.id);
    return Promise.resolve(note);
  }

  public async setNoteState(request: SetNoteStateRequest): Promise<Note> {
    const current: Note = this.require(request.id);
    const note: Note = this.build({
      ...current,
      state: request.state,
      trashedAt: request.state === NoteState.Trashed ? this.tick() : undefined,
    });
    this.notes.set(note.id, note);
    this.changed(note.id);
    return Promise.resolve(note);
  }

  public async deleteNote(request: NoteRequest): Promise<boolean> {
    if (this.notes.get(request.id)?.state !== NoteState.Trashed) {
      return Promise.resolve(false);
    }
    this.notes.delete(request.id);
    this.changed(undefined);
    return Promise.resolve(true);
  }

  public async emptyTrash(): Promise<number> {
    const trashed: ReadonlyArray<Note> = [...this.notes.values()].filter(
      (note: Note): boolean => note.state === NoteState.Trashed,
    );
    for (const note of trashed) {
      this.notes.delete(note.id);
    }
    this.changed(undefined);
    return Promise.resolve(trashed.length);
  }

  public async listNotebooks(): Promise<ReadonlyArray<Notebook>> {
    return Promise.resolve(
      [...this.notebooks.values()]
        .map((notebook: Notebook): Notebook => ({
          ...notebook,
          noteCount: [...this.notes.values()].filter(
            (note: Note): boolean => note.notebookId === notebook.id && note.state !== NoteState.Trashed,
          ).length,
        }))
        .sort((left: Notebook, right: Notebook): number => left.name.localeCompare(right.name)),
    );
  }

  public async createNotebook(request: CreateNotebookRequest): Promise<Notebook> {
    const now: string = this.tick();
    const notebook: Notebook = {
      id: this.newNotebookId(),
      parentId: request.parentId,
      name: request.name.trim(),
      noteCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.notebooks.set(notebook.id, notebook);
    this.changed(undefined);
    return Promise.resolve(notebook);
  }

  public async renameNotebook(request: RenameNotebookRequest): Promise<Notebook> {
    const current: Notebook | undefined = this.notebooks.get(request.id);
    if (current === undefined) {
      throw new Error('There is no such notebook.');
    }
    const notebook: Notebook = { ...current, name: request.name.trim(), updatedAt: this.tick() };
    this.notebooks.set(notebook.id, notebook);
    this.changed(undefined);
    return Promise.resolve(notebook);
  }

  public async deleteNotebook(request: NotebookRequest): Promise<number> {
    const tree: ReadonlySet<NotebookId> = this.subtree(request.id);
    let moved: number = 0;
    const now: string = this.tick();
    for (const note of [...this.notes.values()]) {
      if (note.notebookId !== undefined && tree.has(note.notebookId)) {
        const isTrashed: boolean = note.state === NoteState.Trashed;
        moved += isTrashed ? 0 : 1;
        this.notes.set(
          note.id,
          this.build({
            ...note,
            notebookId: undefined,
            state: NoteState.Trashed,
            trashedAt: isTrashed ? note.trashedAt : now,
          }),
        );
      }
    }
    for (const id of tree) {
      this.notebooks.delete(id);
    }
    this.changed(undefined);
    return Promise.resolve(moved);
  }

  public async listTags(): Promise<ReadonlyArray<TagCount>> {
    const counts: Map<string, number> = new Map<string, number>();
    for (const note of this.notes.values()) {
      if (note.state === NoteState.Active) {
        for (const tag of note.tags) {
          counts.set(tag, (counts.get(tag) ?? 0) + 1);
        }
      }
    }
    return Promise.resolve(
      [...counts.entries()]
        .map(([name, count]: [string, number]): TagCount => ({ name, count }))
        .sort((left: TagCount, right: TagCount): number => left.name.localeCompare(right.name)),
    );
  }

  public async listBacklinks(request: NoteRequest): Promise<ReadonlyArray<NoteSummary>> {
    const target: Note | undefined = this.notes.get(request.id);
    if (target === undefined) {
      return Promise.resolve([]);
    }
    const key: string = titleKey(target.title);
    return Promise.resolve(
      [...this.notes.values()]
        .filter(
          (note: Note): boolean =>
            note.id !== target.id &&
            note.state !== NoteState.Trashed &&
            extractWikiLinks(note.body).some((title: string): boolean => titleKey(title) === key),
        )
        .map((note: Note): NoteSummary => this.summaryOf(note)),
    );
  }

  public async suggestLinks(request: SuggestLinksRequest): Promise<ReadonlyArray<NoteLink>> {
    const key: string = titleKey(request.query);
    return Promise.resolve(
      [...this.notes.values()]
        .filter((note: Note): boolean => note.state !== NoteState.Trashed && titleKey(note.title).includes(key))
        .sort(
          (left: Note, right: Note): number =>
            Number(titleKey(right.title).startsWith(key)) - Number(titleKey(left.title).startsWith(key)),
        )
        .slice(0, request.limit ?? 8)
        .map((note: Note): NoteLink => ({ id: note.id, title: note.title })),
    );
  }

  public async findNote(request: FindNoteRequest): Promise<Note | undefined> {
    const key: string = titleKey(request.title);
    return Promise.resolve(
      [...this.notes.values()].find(
        (note: Note): boolean => note.state !== NoteState.Trashed && titleKey(note.title) === key,
      ),
    );
  }

  public async listRevisions(request: NoteRequest): Promise<ReadonlyArray<NoteRevision>> {
    return Promise.resolve(
      this.revisions
        .filter((revision: NoteRevisionDetail): boolean => revision.noteId === request.id)
        .map((revision: NoteRevisionDetail): NoteRevision => ({
          id: revision.id,
          noteId: revision.noteId,
          title: revision.title,
          createdAt: revision.createdAt,
          wordCount: revision.wordCount,
        }))
        .reverse(),
    );
  }

  public async getRevision(request: RevisionRequest): Promise<NoteRevisionDetail | undefined> {
    return Promise.resolve(this.revisions.find((revision: NoteRevisionDetail): boolean => revision.id === request.id));
  }

  public async restoreRevision(request: RestoreRevisionRequest): Promise<Note> {
    const revision: NoteRevisionDetail | undefined = this.revisions.find(
      (each: NoteRevisionDetail): boolean => each.id === request.revisionId && each.noteId === request.noteId,
    );
    if (revision === undefined) {
      throw new Error('That revision is not one of this note.');
    }
    const current: Note = this.require(request.noteId);
    this.keepRevision(current);
    const note: Note = this.build({
      ...current,
      customTitle: revision.customTitle,
      body: revision.body,
      updatedAt: this.tick(),
    });
    this.notes.set(note.id, note);
    this.changed(note.id);
    return Promise.resolve(note);
  }

  public async addAttachment(request: AddAttachmentRequest): Promise<Attachment> {
    const extension: string =
      /^data:image\/(png|jpeg|gif|webp)/.exec(request.dataUrl)?.[1]?.replace('jpeg', 'jpg') ?? 'png';
    const id: string = `${(this.images.size + 1).toString(16).padStart(64, '0')}.${extension}`;
    if (!isAttachmentId(id)) {
      throw new Error('Could not make an attachment id.');
    }
    this.images.set(id, { id, dataUrl: request.dataUrl });
    return Promise.resolve({
      id,
      fileName: request.fileName,
      mediaType: `image/${extension}`,
      size: request.dataUrl.length,
    });
  }

  public async readAttachment(request: AttachmentRequest): Promise<AttachmentData | undefined> {
    return Promise.resolve(this.images.get(request.id));
  }

  public async importNotes(_request: ImportNotesRequest): Promise<ImportResult | undefined> {
    return Promise.resolve(undefined);
  }

  public async exportNotes(_request: ExportNotesRequest): Promise<ExportResult | undefined> {
    return Promise.resolve(undefined);
  }

  public async exportNote(_request: ExportNoteRequest): Promise<ExportResult | undefined> {
    return Promise.resolve(undefined);
  }

  public async printNote(request: NoteRequest): Promise<boolean> {
    this.requests.push('printNote');
    return Promise.resolve(this.notes.has(request.id));
  }

  public async listTemplates(): Promise<ReadonlyArray<NoteTemplate>> {
    return Promise.resolve(
      [...this.templates.values()].sort((left: NoteTemplate, right: NoteTemplate): number =>
        left.name.localeCompare(right.name),
      ),
    );
  }

  public async saveTemplate(request: SaveTemplateRequest): Promise<NoteTemplate> {
    const note: Note | undefined = this.notes.get(request.noteId);
    if (note === undefined) {
      throw new Error('There is no such note.');
    }
    const name: string = request.name.trim();
    const existing: NoteTemplate | undefined = [...this.templates.values()].find(
      (each: NoteTemplate): boolean => titleKey(each.name) === titleKey(name),
    );
    const template: NoteTemplate = {
      id: existing?.id ?? this.templates.size + 1,
      name,
      title: note.customTitle,
      body: note.body,
      tags: note.tags,
      isDaily: existing?.isDaily ?? false,
      updatedAt: this.tick(),
    };
    this.templates.set(template.id, template);
    return Promise.resolve(template);
  }

  public async deleteTemplate(request: TemplateRequest): Promise<boolean> {
    return Promise.resolve(this.templates.delete(request.id));
  }

  public async openDailyNote(): Promise<Note> {
    this.requests.push('openDailyNote');
    const existing: Note | undefined = this.daily === undefined ? undefined : this.notes.get(this.daily);
    if (existing !== undefined && existing.state !== NoteState.Trashed) {
      return existing;
    }
    const template: NoteTemplate | undefined = [...this.templates.values()].find(
      (each: NoteTemplate): boolean => each.isDaily,
    );
    const note: Note =
      template === undefined
        ? await this.createNote({ body: fillTemplate('# {{today}}\n\n', new Date(this.clock)) })
        : await this.createFromTemplate({ templateId: template.id });
    this.daily = note.id;
    return note;
  }

  public async setDailyTemplate(request: DailyTemplateRequest): Promise<boolean> {
    for (const [id, template] of this.templates) {
      this.templates.set(id, { ...template, isDaily: id === request.id });
    }
    return Promise.resolve(true);
  }

  public async createFromTemplate(request: CreateFromTemplateRequest): Promise<Note> {
    const template: NoteTemplate | undefined = this.templates.get(request.templateId);
    if (template === undefined) {
      throw new Error('There is no such template.');
    }
    const now: Date = new Date(this.clock);
    return this.createNote({
      notebookId: request.notebookId,
      title: fillTemplate(template.title, now),
      body: fillTemplate(template.body, now),
      tags: template.tags,
    });
  }

  public async getMirror(): Promise<NotesMirrorStatus> {
    return Promise.resolve(this.mirror);
  }

  public async chooseMirrorFolder(): Promise<NotesMirrorStatus> {
    this.mirror = {
      folder: '/Users/preview/iCloud Drive/Orbit Notes',
      lastSyncedAt: new Date().toISOString(),
      lastError: undefined,
      notes: this.notes.size,
    };
    return this.announceMirror();
  }

  public async stopMirror(): Promise<NotesMirrorStatus> {
    this.mirror = { folder: undefined, lastSyncedAt: undefined, lastError: undefined, notes: 0 };
    return this.announceMirror();
  }

  public onMirrorChanged(listener: NotesMirrorStatusListener): Unsubscribe {
    this.mirrorListeners.add(listener);
    return (): void => {
      this.mirrorListeners.delete(listener);
    };
  }

  public async undoLinksRenamed(_request: UndoLinksRenamedRequest): Promise<number> {
    return Promise.resolve(0);
  }

  public onLinksRenamed(listener: LinksRenamedListener): Unsubscribe {
    this.renameListeners.add(listener);
    return (): void => {
      this.renameListeners.delete(listener);
    };
  }

  public async addFileAttachment(request: AddFileAttachmentRequest): Promise<Attachment> {
    const isPdf: boolean = request.bytes[0] === 0x25 && request.bytes[1] === 0x50;
    const extension: string = /\.([a-z0-9]{1,10})$/i.exec(request.fileName)?.[1]?.toLowerCase() ?? 'bin';
    const id: string = `${(this.files.size + this.images.size + 1).toString(16).padStart(64, 'f')}.${extension}`;
    if (!isAttachmentId(id)) {
      throw new Error('Could not make an attachment id.');
    }
    const attachment: Attachment = {
      id,
      fileName: request.fileName,
      mediaType: isPdf ? 'application/pdf' : 'application/octet-stream',
      size: request.bytes.byteLength,
    };
    this.files.set(id, attachment);
    if (isPdf) {
      this.pdfs.set(id, request.bytes);
    }
    return Promise.resolve(attachment);
  }

  public async chooseAttachments(): Promise<ReadonlyArray<Attachment>> {
    const kept: Array<Attachment> = [];
    for (const file of this.toChoose) {
      kept.push(await this.addFileAttachment(file));
    }
    return kept;
  }

  public async getAttachment(request: AttachmentRequest): Promise<Attachment | undefined> {
    return Promise.resolve(this.files.get(request.id));
  }

  /** Programs ask first, as in the main process. */
  public async openAttachment(request: OpenNoteAttachmentRequest): Promise<OpenNoteAttachmentResult> {
    const isProgram: boolean = /\.(exe|app|dmg|pkg|sh)$/i.test(this.files.get(request.id)?.fileName ?? '');
    if (isProgram && !request.isConfirmed) {
      return Promise.resolve({ isOpened: false, risk: NoteAttachmentRisk.Dangerous });
    }
    this.opened.push(request.id);
    return Promise.resolve(isProgram ? { isOpened: true, risk: NoteAttachmentRisk.Dangerous } : { isOpened: true });
  }

  public async previewAttachment(request: AttachmentRequest): Promise<boolean> {
    const isPdf: boolean = this.files.get(request.id)?.mediaType === 'application/pdf';
    if (isPdf) {
      this.previewed.push(request.id);
    }
    return Promise.resolve(isPdf);
  }

  public async readPdf(request: AttachmentRequest): Promise<NotePdf> {
    const bytes: Uint8Array | undefined = this.pdfs.get(request.id);
    if (bytes !== undefined) {
      return Promise.resolve({ status: NotePdfStatus.Ready, bytes });
    }
    return Promise.resolve({
      status: this.files.has(request.id) ? NotePdfStatus.Unshowable : NotePdfStatus.Missing,
      bytes: undefined,
    });
  }

  public async getAttachmentUsage(): Promise<AttachmentUsage> {
    const sizes: ReadonlyArray<number> = [...this.files.values()].map((file: Attachment): number => file.size);
    return Promise.resolve({
      files: this.files.size + this.images.size,
      bytes: sizes.reduce((total: number, size: number): number => total + size, 0),
    });
  }

  /** Acts as the main process saying a rename brought links up to date, for tests. */
  public announceLinksRenamed(renamed: LinksRenamed): void {
    for (const listener of this.renameListeners) {
      listener(renamed);
    }
  }

  public onChanged(listener: NotesChangedListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private async announceMirror(): Promise<NotesMirrorStatus> {
    for (const listener of this.mirrorListeners) {
      listener(this.mirror);
    }
    return Promise.resolve(this.mirror);
  }

  private inScope(note: Note, scope: NoteScope): boolean {
    switch (scope) {
      case NoteScope.All:
        return note.state === NoteState.Active;
      case NoteScope.Pinned:
        return note.state === NoteState.Active && note.isPinned;
      case NoteScope.Archived:
        return note.state === NoteState.Archived;
      case NoteScope.Trash:
        return note.state === NoteState.Trashed;
    }
  }

  private compare(left: Note, right: Note, request: ListNotesRequest): number {
    if (request.scope === NoteScope.All && left.isPinned !== right.isPinned) {
      return left.isPinned ? -1 : 1;
    }
    switch (request.sort) {
      case NoteSort.Updated:
        return right.updatedAt.localeCompare(left.updatedAt);
      case NoteSort.Created:
        return right.createdAt.localeCompare(left.createdAt);
      case NoteSort.Title:
        return left.title.localeCompare(right.title, undefined, { sensitivity: 'base' });
    }
  }

  private subtree(id: NotebookId): ReadonlySet<NotebookId> {
    const tree: Set<NotebookId> = new Set<NotebookId>([id]);
    let grew: boolean = true;
    while (grew) {
      grew = false;
      for (const notebook of this.notebooks.values()) {
        if (notebook.parentId !== undefined && tree.has(notebook.parentId) && !tree.has(notebook.id)) {
          tree.add(notebook.id);
          grew = true;
        }
      }
    }
    return tree;
  }

  private keepRevision(note: Note): void {
    this.revisions.push({
      id: this.nextRevision++,
      noteId: note.id,
      title: note.title,
      customTitle: note.customTitle,
      body: note.body,
      wordCount: note.wordCount,
      createdAt: this.tick(),
    });
  }

  private build(fields: Omit<Note, 'title' | 'preview' | 'wordCount'>): Note {
    const title: string = deriveTitle(fields.customTitle, fields.body);
    return { ...fields, title, preview: previewOf(title, fields.body), wordCount: countWords(fields.body) };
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

  private require(id: NoteId): Note {
    const note: Note | undefined = this.notes.get(id);
    if (note === undefined) {
      throw new Error('There is no such note.');
    }
    return note;
  }

  private changed(noteId: NoteId | undefined): void {
    const change: NotesChanged = { noteId };
    for (const listener of this.listeners) {
      listener(change);
    }
  }

  private tick(): string {
    this.clock += 60_000;
    return new Date(this.clock).toISOString();
  }

  private newNoteId(): NoteId {
    const id: string = `note-${crypto.randomUUID()}`;
    if (!isNoteId(id)) {
      throw new Error('Could not make a note id.');
    }
    return id;
  }

  private newNotebookId(): NotebookId {
    const id: string = `notebook-${crypto.randomUUID()}`;
    if (!isNotebookId(id)) {
      throw new Error('Could not make a notebook id.');
    }
    return id;
  }

  private addSamples(): void {
    const work: NotebookId = this.sampleNotebook('Work', undefined);
    const meetings: NotebookId = this.sampleNotebook('Meetings', work);
    const personal: NotebookId = this.sampleNotebook('Personal', undefined);
    this.sampleNote(
      undefined,
      true,
      [],
      [
        '# Welcome to Notes',
        '',
        'Notes live on this computer, in Orbit. Write in **Markdown**, and see it rendered beside you.',
        '',
        '- [x] Link notes with [[Project plan]]',
        '- [ ] Paste images straight in',
        '- [ ] Import a folder of files, or a Notion export',
      ],
    );
    this.sampleNote(
      work,
      false,
      ['work', 'planning'],
      [
        '# Project plan',
        '',
        '| Phase | When |',
        '| --- | --- |',
        '| Design | November |',
        '| Build | December |',
        '',
        '> Ship the thin version first.',
      ],
    );
    this.sampleNote(
      meetings,
      false,
      ['work'],
      ['# Standup, Monday', '', 'Went through the [[Project plan]]. Next: the editor toolbar.'],
    );
    this.sampleNote(
      personal,
      false,
      ['reading'],
      ['# Reading list', '', '1. [ ] The Pragmatic Programmer', '2. [x] A Philosophy of Software Design'],
    );
  }

  private sampleNotebook(name: string, parentId: NotebookId | undefined): NotebookId {
    const now: string = this.tick();
    const id: NotebookId = this.newNotebookId();
    this.notebooks.set(id, { id, parentId, name, noteCount: 0, createdAt: now, updatedAt: now });
    return id;
  }

  private sampleNote(
    notebookId: NotebookId | undefined,
    isPinned: boolean,
    tags: ReadonlyArray<string>,
    lines: ReadonlyArray<string>,
  ): void {
    const now: string = this.tick();
    const note: Note = this.build({
      id: this.newNoteId(),
      notebookId,
      customTitle: '',
      body: lines.join('\n'),
      tags,
      isPinned,
      state: NoteState.Active,
      createdAt: now,
      updatedAt: now,
      trashedAt: undefined,
    });
    this.notes.set(note.id, note);
  }
}
