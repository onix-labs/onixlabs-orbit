import * as z from 'zod';

import type { NoteRevisionDetail } from '../../notes/note-revision-detail';
import { noteRevisionDetailSchema } from '../../notes/note-revision-detail-schema';
import type { RevisionRequest } from '../../notes/revision-request';
import { revisionRequestSchema } from '../../notes/revision-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads one earlier version of a note.
 */
export const getRevisionContract: InvokeContract<RevisionRequest, NoteRevisionDetail | undefined> = {
  channel: IpcChannel.NotesGetRevision,
  request: revisionRequestSchema,
  response: z.union([noteRevisionDetailSchema, z.undefined()]),
};
