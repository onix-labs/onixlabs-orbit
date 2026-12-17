import { notesLinksRenamedContract } from '@shared/ipc/contracts/notes-links-renamed-contract';
import { undoLinksRenamedContract } from '@shared/ipc/contracts/undo-links-renamed-contract';
import type { LinksRenamed } from '@shared/notes/links-renamed';
import type { LinksRenamedListener } from '@shared/notes/links-renamed-listener';
import type { UndoLinksRenamedRequest } from '@shared/notes/undo-links-renamed-request';
import { addAttachmentContract } from '@shared/ipc/contracts/add-attachment-contract';
import { addFileAttachmentContract } from '@shared/ipc/contracts/add-file-attachment-contract';
import { attachmentUsageContract } from '@shared/ipc/contracts/attachment-usage-contract';
import { chooseAttachmentsContract } from '@shared/ipc/contracts/choose-attachments-contract';
import { getAttachmentContract } from '@shared/ipc/contracts/get-attachment-contract';
import { openNoteAttachmentContract } from '@shared/ipc/contracts/open-note-attachment-contract';
import { previewNoteAttachmentContract } from '@shared/ipc/contracts/preview-note-attachment-contract';
import type { AddFileAttachmentRequest } from '@shared/notes/add-file-attachment-request';
import type { AttachmentUsage } from '@shared/notes/attachment-usage';
import type { OpenNoteAttachmentRequest } from '@shared/notes/open-note-attachment-request';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import { createNoteContract } from '@shared/ipc/contracts/create-note-contract';
import { createNotebookContract } from '@shared/ipc/contracts/create-notebook-contract';
import { deleteNoteContract } from '@shared/ipc/contracts/delete-note-contract';
import { deleteNotebookContract } from '@shared/ipc/contracts/delete-notebook-contract';
import { emptyTrashContract } from '@shared/ipc/contracts/empty-trash-contract';
import { exportNoteContract } from '@shared/ipc/contracts/export-note-contract';
import { exportNotesContract } from '@shared/ipc/contracts/export-notes-contract';
import { printNoteContract } from '@shared/ipc/contracts/print-note-contract';
import { createFromTemplateContract } from '@shared/ipc/contracts/create-from-template-contract';
import { deleteTemplateContract } from '@shared/ipc/contracts/delete-template-contract';
import { listTemplatesContract } from '@shared/ipc/contracts/list-templates-contract';
import { saveTemplateContract } from '@shared/ipc/contracts/save-template-contract';
import { openDailyNoteContract } from '@shared/ipc/contracts/open-daily-note-contract';
import { setDailyTemplateContract } from '@shared/ipc/contracts/set-daily-template-contract';
import type { DailyTemplateRequest } from '@shared/notes/daily-template-request';
import type { CreateFromTemplateRequest } from '@shared/notes/create-from-template-request';
import type { NoteTemplate } from '@shared/notes/note-template';
import type { SaveTemplateRequest } from '@shared/notes/save-template-request';
import type { TemplateRequest } from '@shared/notes/template-request';
import { findNoteContract } from '@shared/ipc/contracts/find-note-contract';
import { getNoteContract } from '@shared/ipc/contracts/get-note-contract';
import { getRevisionContract } from '@shared/ipc/contracts/get-revision-contract';
import { importNotesContract } from '@shared/ipc/contracts/import-notes-contract';
import { listBacklinksContract } from '@shared/ipc/contracts/list-backlinks-contract';
import { listNotebooksContract } from '@shared/ipc/contracts/list-notebooks-contract';
import { listNotesContract } from '@shared/ipc/contracts/list-notes-contract';
import { listRevisionsContract } from '@shared/ipc/contracts/list-revisions-contract';
import { listTagsContract } from '@shared/ipc/contracts/list-tags-contract';
import { notesChangedContract } from '@shared/ipc/contracts/notes-changed-contract';
import { chooseNotesMirrorFolderContract } from '@shared/ipc/contracts/choose-notes-mirror-folder-contract';
import { getNotesMirrorContract } from '@shared/ipc/contracts/get-notes-mirror-contract';
import { notesMirrorChangedContract } from '@shared/ipc/contracts/notes-mirror-changed-contract';
import { stopNotesMirrorContract } from '@shared/ipc/contracts/stop-notes-mirror-contract';
import type { NotesMirrorStatus } from '@shared/notes/notes-mirror-status';
import type { NotesMirrorStatusListener } from '@shared/notes/notes-mirror-status-listener';
import { readAttachmentContract } from '@shared/ipc/contracts/read-attachment-contract';
import { readNotePdfContract } from '@shared/ipc/contracts/read-note-pdf-contract';
import { renameNotebookContract } from '@shared/ipc/contracts/rename-notebook-contract';
import { restoreRevisionContract } from '@shared/ipc/contracts/restore-revision-contract';
import { setNoteStateContract } from '@shared/ipc/contracts/set-note-state-contract';
import { suggestLinksContract } from '@shared/ipc/contracts/suggest-links-contract';
import { updateNoteContract } from '@shared/ipc/contracts/update-note-contract';
import type { NotesApi } from '@shared/ipc/notes-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AddAttachmentRequest } from '@shared/notes/add-attachment-request';
import type { NotePdf } from '@shared/notes/note-pdf';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentRequest } from '@shared/notes/attachment-request';
import type { CreateNoteRequest } from '@shared/notes/create-note-request';
import type { CreateNotebookRequest } from '@shared/notes/create-notebook-request';
import type { ExportNoteRequest } from '@shared/notes/export-note-request';
import type { ExportNotesRequest } from '@shared/notes/export-notes-request';
import type { ExportResult } from '@shared/notes/export-result';
import type { FindNoteRequest } from '@shared/notes/find-note-request';
import type { ImportNotesRequest } from '@shared/notes/import-notes-request';
import type { ImportResult } from '@shared/notes/import-result';
import type { ListNotesRequest } from '@shared/notes/list-notes-request';
import type { Note } from '@shared/notes/note';
import type { NoteLink } from '@shared/notes/note-link';
import type { NoteRequest } from '@shared/notes/note-request';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookRequest } from '@shared/notes/notebook-request';
import type { NotesChanged } from '@shared/notes/notes-changed';
import type { NotesChangedListener } from '@shared/notes/notes-changed-listener';
import type { RenameNotebookRequest } from '@shared/notes/rename-notebook-request';
import type { RestoreRevisionRequest } from '@shared/notes/restore-revision-request';
import type { RevisionRequest } from '@shared/notes/revision-request';
import type { SetNoteStateRequest } from '@shared/notes/set-note-state-request';
import type { SuggestLinksRequest } from '@shared/notes/suggest-links-request';
import type { TagCount } from '@shared/notes/tag-count';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the notes part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createNotesApi(port: IpcRendererPort): NotesApi {
  const listNotes: Invoker<ListNotesRequest, ReadonlyArray<NoteSummary>> = createInvoker(port, listNotesContract);
  const getNote: Invoker<NoteRequest, Note | undefined> = createInvoker(port, getNoteContract);
  const createNote: Invoker<CreateNoteRequest, Note> = createInvoker(port, createNoteContract);
  const updateNote: Invoker<UpdateNoteRequest, Note> = createInvoker(port, updateNoteContract);
  const setNoteState: Invoker<SetNoteStateRequest, Note> = createInvoker(port, setNoteStateContract);
  const deleteNote: Invoker<NoteRequest, boolean> = createInvoker(port, deleteNoteContract);
  const emptyTrash: Invoker<undefined, number> = createInvoker(port, emptyTrashContract);
  const listNotebooks: Invoker<undefined, ReadonlyArray<Notebook>> = createInvoker(port, listNotebooksContract);
  const createNotebook: Invoker<CreateNotebookRequest, Notebook> = createInvoker(port, createNotebookContract);
  const renameNotebook: Invoker<RenameNotebookRequest, Notebook> = createInvoker(port, renameNotebookContract);
  const deleteNotebook: Invoker<NotebookRequest, number> = createInvoker(port, deleteNotebookContract);
  const listTags: Invoker<undefined, ReadonlyArray<TagCount>> = createInvoker(port, listTagsContract);
  const listBacklinks: Invoker<NoteRequest, ReadonlyArray<NoteSummary>> = createInvoker(port, listBacklinksContract);
  const suggestLinks: Invoker<SuggestLinksRequest, ReadonlyArray<NoteLink>> = createInvoker(port, suggestLinksContract);
  const findNote: Invoker<FindNoteRequest, Note | undefined> = createInvoker(port, findNoteContract);
  const listRevisions: Invoker<NoteRequest, ReadonlyArray<NoteRevision>> = createInvoker(port, listRevisionsContract);
  const getRevision: Invoker<RevisionRequest, NoteRevisionDetail | undefined> = createInvoker(
    port,
    getRevisionContract,
  );
  const restoreRevision: Invoker<RestoreRevisionRequest, Note> = createInvoker(port, restoreRevisionContract);
  const addAttachment: Invoker<AddAttachmentRequest, Attachment> = createInvoker(port, addAttachmentContract);
  const readAttachment: Invoker<AttachmentRequest, AttachmentData | undefined> = createInvoker(
    port,
    readAttachmentContract,
  );
  const importNotes: Invoker<ImportNotesRequest, ImportResult | undefined> = createInvoker(port, importNotesContract);
  const exportNotes: Invoker<ExportNotesRequest, ExportResult | undefined> = createInvoker(port, exportNotesContract);
  const exportNote: Invoker<ExportNoteRequest, ExportResult | undefined> = createInvoker(port, exportNoteContract);
  const printNote: Invoker<NoteRequest, boolean> = createInvoker(port, printNoteContract);
  const listTemplates: Invoker<undefined, ReadonlyArray<NoteTemplate>> = createInvoker(port, listTemplatesContract);
  const saveTemplate: Invoker<SaveTemplateRequest, NoteTemplate> = createInvoker(port, saveTemplateContract);
  const deleteTemplate: Invoker<TemplateRequest, boolean> = createInvoker(port, deleteTemplateContract);
  const createFromTemplate: Invoker<CreateFromTemplateRequest, Note> = createInvoker(port, createFromTemplateContract);
  const openDailyNote: Invoker<undefined, Note> = createInvoker(port, openDailyNoteContract);
  const setDailyTemplate: Invoker<DailyTemplateRequest, boolean> = createInvoker(port, setDailyTemplateContract);
  const onNotesChanged: Subscriber<NotesChanged> = createSubscriber(port, notesChangedContract);
  const getMirror: Invoker<undefined, NotesMirrorStatus> = createInvoker(port, getNotesMirrorContract);
  const chooseMirrorFolder: Invoker<undefined, NotesMirrorStatus> = createInvoker(
    port,
    chooseNotesMirrorFolderContract,
  );
  const stopMirror: Invoker<undefined, NotesMirrorStatus> = createInvoker(port, stopNotesMirrorContract);
  const onMirrorChanged: Subscriber<NotesMirrorStatus> = createSubscriber(port, notesMirrorChangedContract);
  const undoLinksRenamed: Invoker<UndoLinksRenamedRequest, number> = createInvoker(port, undoLinksRenamedContract);
  const onLinksRenamed: Subscriber<LinksRenamed> = createSubscriber(port, notesLinksRenamedContract);
  const addFileAttachment: Invoker<AddFileAttachmentRequest, Attachment> = createInvoker(
    port,
    addFileAttachmentContract,
  );
  const chooseAttachments: Invoker<undefined, ReadonlyArray<Attachment>> = createInvoker(
    port,
    chooseAttachmentsContract,
  );
  const getAttachment: Invoker<AttachmentRequest, Attachment | undefined> = createInvoker(port, getAttachmentContract);
  const openAttachment: Invoker<OpenNoteAttachmentRequest, OpenNoteAttachmentResult> = createInvoker(
    port,
    openNoteAttachmentContract,
  );
  const previewAttachment: Invoker<AttachmentRequest, boolean> = createInvoker(port, previewNoteAttachmentContract);
  const readPdf: Invoker<AttachmentRequest, NotePdf> = createInvoker(port, readNotePdfContract);
  const getAttachmentUsage: Invoker<undefined, AttachmentUsage> = createInvoker(port, attachmentUsageContract);
  return {
    listNotes: async (request: ListNotesRequest): Promise<ReadonlyArray<NoteSummary>> => listNotes(request),
    getNote: async (request: NoteRequest): Promise<Note | undefined> => getNote(request),
    createNote: async (request: CreateNoteRequest): Promise<Note> => createNote(request),
    updateNote: async (request: UpdateNoteRequest): Promise<Note> => updateNote(request),
    setNoteState: async (request: SetNoteStateRequest): Promise<Note> => setNoteState(request),
    deleteNote: async (request: NoteRequest): Promise<boolean> => deleteNote(request),
    emptyTrash: async (): Promise<number> => emptyTrash(undefined),
    listNotebooks: async (): Promise<ReadonlyArray<Notebook>> => listNotebooks(undefined),
    createNotebook: async (request: CreateNotebookRequest): Promise<Notebook> => createNotebook(request),
    renameNotebook: async (request: RenameNotebookRequest): Promise<Notebook> => renameNotebook(request),
    deleteNotebook: async (request: NotebookRequest): Promise<number> => deleteNotebook(request),
    listTags: async (): Promise<ReadonlyArray<TagCount>> => listTags(undefined),
    listBacklinks: async (request: NoteRequest): Promise<ReadonlyArray<NoteSummary>> => listBacklinks(request),
    suggestLinks: async (request: SuggestLinksRequest): Promise<ReadonlyArray<NoteLink>> => suggestLinks(request),
    findNote: async (request: FindNoteRequest): Promise<Note | undefined> => findNote(request),
    listRevisions: async (request: NoteRequest): Promise<ReadonlyArray<NoteRevision>> => listRevisions(request),
    getRevision: async (request: RevisionRequest): Promise<NoteRevisionDetail | undefined> => getRevision(request),
    restoreRevision: async (request: RestoreRevisionRequest): Promise<Note> => restoreRevision(request),
    addAttachment: async (request: AddAttachmentRequest): Promise<Attachment> => addAttachment(request),
    readAttachment: async (request: AttachmentRequest): Promise<AttachmentData | undefined> => readAttachment(request),
    importNotes: async (request: ImportNotesRequest): Promise<ImportResult | undefined> => importNotes(request),
    exportNotes: async (request: ExportNotesRequest): Promise<ExportResult | undefined> => exportNotes(request),
    exportNote: async (request: ExportNoteRequest): Promise<ExportResult | undefined> => exportNote(request),
    printNote: async (request: NoteRequest): Promise<boolean> => printNote(request),
    listTemplates: async (): Promise<ReadonlyArray<NoteTemplate>> => listTemplates(undefined),
    saveTemplate: async (request: SaveTemplateRequest): Promise<NoteTemplate> => saveTemplate(request),
    deleteTemplate: async (request: TemplateRequest): Promise<boolean> => deleteTemplate(request),
    createFromTemplate: async (request: CreateFromTemplateRequest): Promise<Note> => createFromTemplate(request),
    openDailyNote: async (): Promise<Note> => openDailyNote(undefined),
    setDailyTemplate: async (request: DailyTemplateRequest): Promise<boolean> => setDailyTemplate(request),
    onChanged: (listener: NotesChangedListener): Unsubscribe => onNotesChanged(listener),
    getMirror: async (): Promise<NotesMirrorStatus> => getMirror(undefined),
    chooseMirrorFolder: async (): Promise<NotesMirrorStatus> => chooseMirrorFolder(undefined),
    stopMirror: async (): Promise<NotesMirrorStatus> => stopMirror(undefined),
    onMirrorChanged: (listener: NotesMirrorStatusListener): Unsubscribe => onMirrorChanged(listener),
    undoLinksRenamed: async (request: UndoLinksRenamedRequest): Promise<number> => undoLinksRenamed(request),
    onLinksRenamed: (listener: LinksRenamedListener): Unsubscribe => onLinksRenamed(listener),
    addFileAttachment: async (request: AddFileAttachmentRequest): Promise<Attachment> => addFileAttachment(request),
    chooseAttachments: async (): Promise<ReadonlyArray<Attachment>> => chooseAttachments(undefined),
    getAttachment: async (request: AttachmentRequest): Promise<Attachment | undefined> => getAttachment(request),
    openAttachment: async (request: OpenNoteAttachmentRequest): Promise<OpenNoteAttachmentResult> =>
      openAttachment(request),
    previewAttachment: async (request: AttachmentRequest): Promise<boolean> => previewAttachment(request),
    readPdf: async (request: AttachmentRequest): Promise<NotePdf> => readPdf(request),
    getAttachmentUsage: async (): Promise<AttachmentUsage> => getAttachmentUsage(undefined),
  };
}
