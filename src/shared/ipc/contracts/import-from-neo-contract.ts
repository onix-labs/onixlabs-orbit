import type { NeoImportRequest } from '../../browser/neo-import-request';
import { neoImportRequestSchema } from '../../browser/neo-import-request-schema';
import type { NeoImportResult } from '../../browser/neo-import-result';
import { neoImportResultSchema } from '../../browser/neo-import-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Imports Neo's bookmarks (into an "Imported from Neo" folder) and history (leaving out visits
 * already there), reading Neo's folder and never writing to it. Answers with what was imported and
 * the docked apps the window can offer to dock.
 */
export const importFromNeoContract: InvokeContract<NeoImportRequest, NeoImportResult> = {
  channel: IpcChannel.BrowserImportFromNeo,
  request: neoImportRequestSchema,
  response: neoImportResultSchema,
};
