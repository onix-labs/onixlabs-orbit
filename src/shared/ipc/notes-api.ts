import type { LinksRenamedListener } from '../notes/links-renamed-listener';
import type { UndoLinksRenamedRequest } from '../notes/undo-links-renamed-request';
import type { AddAttachmentRequest } from '../notes/add-attachment-request';
import type { AddFileAttachmentRequest } from '../notes/add-file-attachment-request';
import type { AttachmentUsage } from '../notes/attachment-usage';
import type { OpenNoteAttachmentRequest } from '../notes/open-note-attachment-request';
import type { OpenNoteAttachmentResult } from '../notes/open-note-attachment-result';
import type { Attachment } from '../notes/attachment';
import type { AttachmentData } from '../notes/attachment-data';
import type { AttachmentRequest } from '../notes/attachment-request';
import type { NotePdf } from '../notes/note-pdf';
import type { CreateFromTemplateRequest } from '../notes/create-from-template-request';
import type { CreateNoteRequest } from '../notes/create-note-request';
import type { DailyTemplateRequest } from '../notes/daily-template-request';
import type { CreateNotebookRequest } from '../notes/create-notebook-request';
import type { ExportNoteRequest } from '../notes/export-note-request';
import type { ExportNotesRequest } from '../notes/export-notes-request';
import type { ExportResult } from '../notes/export-result';
import type { FindNoteRequest } from '../notes/find-note-request';
import type { ImportNotesRequest } from '../notes/import-notes-request';
import type { ImportResult } from '../notes/import-result';
import type { ListNotesRequest } from '../notes/list-notes-request';
import type { Note } from '../notes/note';
import type { NoteLink } from '../notes/note-link';
import type { NoteRequest } from '../notes/note-request';
import type { NoteRevision } from '../notes/note-revision';
import type { NoteRevisionDetail } from '../notes/note-revision-detail';
import type { NoteSummary } from '../notes/note-summary';
import type { NoteTemplate } from '../notes/note-template';
import type { Notebook } from '../notes/notebook';
import type { NotebookRequest } from '../notes/notebook-request';
import type { NotesChangedListener } from '../notes/notes-changed-listener';
import type { NotesMirrorStatus } from '../notes/notes-mirror-status';
import type { NotesMirrorStatusListener } from '../notes/notes-mirror-status-listener';
import type { RenameNotebookRequest } from '../notes/rename-notebook-request';
import type { RestoreRevisionRequest } from '../notes/restore-revision-request';
import type { RevisionRequest } from '../notes/revision-request';
import type { SaveTemplateRequest } from '../notes/save-template-request';
import type { SetNoteStateRequest } from '../notes/set-note-state-request';
import type { SuggestLinksRequest } from '../notes/suggest-links-request';
import type { TagCount } from '../notes/tag-count';
import type { TemplateRequest } from '../notes/template-request';
import type { UpdateNoteRequest } from '../notes/update-note-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * Orbit's own notes: notebooks, notes, tags, links, revisions, images, import and export.
 */
export interface NotesApi {
  listNotes(request: ListNotesRequest): Promise<ReadonlyArray<NoteSummary>>;
  getNote(request: NoteRequest): Promise<Note | undefined>;
  createNote(request: CreateNoteRequest): Promise<Note>;
  updateNote(request: UpdateNoteRequest): Promise<Note>;
  setNoteState(request: SetNoteStateRequest): Promise<Note>;
  deleteNote(request: NoteRequest): Promise<boolean>;
  emptyTrash(): Promise<number>;
  listNotebooks(): Promise<ReadonlyArray<Notebook>>;
  createNotebook(request: CreateNotebookRequest): Promise<Notebook>;
  renameNotebook(request: RenameNotebookRequest): Promise<Notebook>;
  deleteNotebook(request: NotebookRequest): Promise<number>;
  listTags(): Promise<ReadonlyArray<TagCount>>;
  listBacklinks(request: NoteRequest): Promise<ReadonlyArray<NoteSummary>>;
  suggestLinks(request: SuggestLinksRequest): Promise<ReadonlyArray<NoteLink>>;
  findNote(request: FindNoteRequest): Promise<Note | undefined>;
  listRevisions(request: NoteRequest): Promise<ReadonlyArray<NoteRevision>>;
  getRevision(request: RevisionRequest): Promise<NoteRevisionDetail | undefined>;
  restoreRevision(request: RestoreRevisionRequest): Promise<Note>;
  addAttachment(request: AddAttachmentRequest): Promise<Attachment>;
  readAttachment(request: AttachmentRequest): Promise<AttachmentData | undefined>;
  importNotes(request: ImportNotesRequest): Promise<ImportResult | undefined>;
  exportNotes(request: ExportNotesRequest): Promise<ExportResult | undefined>;
  exportNote(request: ExportNoteRequest): Promise<ExportResult | undefined>;
  /** Opens the system's print dialog for a note. */
  printNote(request: NoteRequest): Promise<boolean>;
  /** Templates for new notes. */
  listTemplates(): Promise<ReadonlyArray<NoteTemplate>>;
  saveTemplate(request: SaveTemplateRequest): Promise<NoteTemplate>;
  deleteTemplate(request: TemplateRequest): Promise<boolean>;
  createFromTemplate(request: CreateFromTemplateRequest): Promise<Note>;
  /** Today's daily note, made from its template if there is none yet. */
  openDailyNote(): Promise<Note>;
  setDailyTemplate(request: DailyTemplateRequest): Promise<boolean>;
  onChanged(listener: NotesChangedListener): Unsubscribe;
  /** The plain-file copy of the notes kept in a folder the user chooses. */
  getMirror(): Promise<NotesMirrorStatus>;
  chooseMirrorFolder(): Promise<NotesMirrorStatus>;
  stopMirror(): Promise<NotesMirrorStatus>;
  onMirrorChanged(listener: NotesMirrorStatusListener): Unsubscribe;
  /** Undoes a rename and the link changes it made; answers how many notes were put back. */
  undoLinksRenamed(request: UndoLinksRenamedRequest): Promise<number>;
  onLinksRenamed(listener: LinksRenamedListener): Unsubscribe;
  /** Keeps any file the window read, such as one dropped on the editor. */
  addFileAttachment(request: AddFileAttachmentRequest): Promise<Attachment>;
  /** Shows the file chooser and keeps the files chosen; none when the user cancels. */
  chooseAttachments(): Promise<ReadonlyArray<Attachment>>;
  getAttachment(request: AttachmentRequest): Promise<Attachment | undefined>;
  /** Opens a file in its default app, or answers the risk the user must confirm first. */
  openAttachment(request: OpenNoteAttachmentRequest): Promise<OpenNoteAttachmentResult>;
  /** Shows a PDF in a window of its own; `false` for anything that is not really one. */
  previewAttachment(request: AttachmentRequest): Promise<boolean>;
  /** Reads a PDF so the note can draw its pages in place, or says why it can't. */
  readPdf(request: AttachmentRequest): Promise<NotePdf>;
  getAttachmentUsage(): Promise<AttachmentUsage>;
}
