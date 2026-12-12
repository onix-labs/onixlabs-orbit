import { undoLinksRenamedContract } from '@shared/ipc/contracts/undo-links-renamed-contract';
import type { UndoLinksRenamedRequest } from '@shared/notes/undo-links-renamed-request';
import { addAttachmentContract } from '@shared/ipc/contracts/add-attachment-contract';
import { createNoteContract } from '@shared/ipc/contracts/create-note-contract';
import { createNotebookContract } from '@shared/ipc/contracts/create-notebook-contract';
import { deleteNoteContract } from '@shared/ipc/contracts/delete-note-contract';
import { deleteNotebookContract } from '@shared/ipc/contracts/delete-notebook-contract';
import { emptyTrashContract } from '@shared/ipc/contracts/empty-trash-contract';
import { exportNoteContract } from '@shared/ipc/contracts/export-note-contract';
import { exportNotesContract } from '@shared/ipc/contracts/export-notes-contract';
import { printNoteContract } from '@shared/ipc/contracts/print-note-contract';
import { findNoteContract } from '@shared/ipc/contracts/find-note-contract';
import { getNoteContract } from '@shared/ipc/contracts/get-note-contract';
import { getRevisionContract } from '@shared/ipc/contracts/get-revision-contract';
import { importNotesContract } from '@shared/ipc/contracts/import-notes-contract';
import { listBacklinksContract } from '@shared/ipc/contracts/list-backlinks-contract';
import { listNotebooksContract } from '@shared/ipc/contracts/list-notebooks-contract';
import { listNotesContract } from '@shared/ipc/contracts/list-notes-contract';
import { listRevisionsContract } from '@shared/ipc/contracts/list-revisions-contract';
import { listTagsContract } from '@shared/ipc/contracts/list-tags-contract';
import { readAttachmentContract } from '@shared/ipc/contracts/read-attachment-contract';
import { renameNotebookContract } from '@shared/ipc/contracts/rename-notebook-contract';
import { restoreRevisionContract } from '@shared/ipc/contracts/restore-revision-contract';
import { setNoteStateContract } from '@shared/ipc/contracts/set-note-state-contract';
import { suggestLinksContract } from '@shared/ipc/contracts/suggest-links-contract';
import { updateNoteContract } from '@shared/ipc/contracts/update-note-contract';
import type { AddAttachmentRequest } from '@shared/notes/add-attachment-request';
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
import type { RenameNotebookRequest } from '@shared/notes/rename-notebook-request';
import type { RestoreRevisionRequest } from '@shared/notes/restore-revision-request';
import type { RevisionRequest } from '@shared/notes/revision-request';
import type { SetNoteStateRequest } from '@shared/notes/set-note-state-request';
import type { SuggestLinksRequest } from '@shared/notes/suggest-links-request';
import type { TagCount } from '@shared/notes/tag-count';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';

import type { IpcInvocation } from '../ipc/ipc-invocation';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { NotesService } from './notes-service';
import type { NotesTransfer } from './notes-transfer';

/**
 * Answers the notes requests from Orbit's windows.
 */
export class NotesHandlers {
  public constructor(
    private readonly service: NotesService,
    private readonly transfer: NotesTransfer,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listNotesContract, async (request: ListNotesRequest): Promise<ReadonlyArray<NoteSummary>> =>
      this.service.listNotes(request),
    );
    registry.handle(getNoteContract, async (request: NoteRequest): Promise<Note | undefined> =>
      this.service.getNote(request.id),
    );
    registry.handle(createNoteContract, async (request: CreateNoteRequest): Promise<Note> =>
      this.service.createNote(request),
    );
    registry.handle(updateNoteContract, async (request: UpdateNoteRequest): Promise<Note> =>
      this.service.updateNote(request),
    );
    registry.handle(setNoteStateContract, async (request: SetNoteStateRequest): Promise<Note> =>
      this.service.setNoteState(request.id, request.state),
    );
    registry.handle(deleteNoteContract, async (request: NoteRequest): Promise<boolean> =>
      this.service.deleteNote(request.id),
    );
    registry.handle(emptyTrashContract, async (): Promise<number> => this.service.emptyTrash());
    registry.handle(listNotebooksContract, async (): Promise<ReadonlyArray<Notebook>> => this.service.listNotebooks());
    registry.handle(createNotebookContract, async (request: CreateNotebookRequest): Promise<Notebook> =>
      this.service.createNotebook(request),
    );
    registry.handle(renameNotebookContract, async (request: RenameNotebookRequest): Promise<Notebook> =>
      this.service.renameNotebook(request.id, request.name),
    );
    registry.handle(deleteNotebookContract, async (request: NotebookRequest): Promise<number> =>
      this.service.deleteNotebook(request.id),
    );
    registry.handle(listTagsContract, async (): Promise<ReadonlyArray<TagCount>> => this.service.listTags());
    registry.handle(listBacklinksContract, async (request: NoteRequest): Promise<ReadonlyArray<NoteSummary>> =>
      this.service.listBacklinks(request.id),
    );
    registry.handle(suggestLinksContract, async (request: SuggestLinksRequest): Promise<ReadonlyArray<NoteLink>> =>
      this.service.suggestLinks(request.query, request.limit),
    );
    registry.handle(findNoteContract, async (request: FindNoteRequest): Promise<Note | undefined> =>
      this.service.findNote(request.title, request.fromNoteId),
    );
    registry.handle(listRevisionsContract, async (request: NoteRequest): Promise<ReadonlyArray<NoteRevision>> =>
      this.service.listRevisions(request.id),
    );
    registry.handle(getRevisionContract, async (request: RevisionRequest): Promise<NoteRevisionDetail | undefined> =>
      this.service.getRevision(request.id),
    );
    registry.handle(restoreRevisionContract, async (request: RestoreRevisionRequest): Promise<Note> =>
      this.service.restoreRevision(request.noteId, request.revisionId),
    );
    registry.handle(addAttachmentContract, async (request: AddAttachmentRequest): Promise<Attachment> =>
      this.service.addAttachment(request),
    );
    registry.handle(readAttachmentContract, async (request: AttachmentRequest): Promise<AttachmentData | undefined> =>
      this.service.readAttachment(request.id),
    );
    registry.handle(undoLinksRenamedContract, async (request: UndoLinksRenamedRequest): Promise<number> =>
      this.service.undoLinksRenamed(request.renameId),
    );
    registry.handle(
      importNotesContract,
      async (request: ImportNotesRequest, sender: IpcInvocation): Promise<ImportResult | undefined> =>
        this.transfer.importNotes(request.source, sender.senderId),
    );
    registry.handle(
      exportNotesContract,
      async (request: ExportNotesRequest, sender: IpcInvocation): Promise<ExportResult | undefined> =>
        this.transfer.exportNotes(request.notebookId, sender.senderId),
    );
    registry.handle(
      exportNoteContract,
      async (request: ExportNoteRequest, sender: IpcInvocation): Promise<ExportResult | undefined> =>
        this.transfer.exportNote(request.id, request.format, sender.senderId),
    );
    registry.handle(printNoteContract, async (request: NoteRequest): Promise<boolean> => {
      await this.transfer.printNote(request.id);
      return true;
    });
  }
}
