import type { SpellCheckOptions } from '../../browser/spell-check-options';
import { spellCheckOptionsSchema } from '../../browser/spell-check-options-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the spell-check languages Orbit can offer, and the system's.
 */
export const getSpellCheckOptionsContract: InvokeContract<EmptyRequest, SpellCheckOptions> = {
  channel: IpcChannel.BrowserGetSpellCheckOptions,
  request: emptyRequestSchema,
  response: spellCheckOptionsSchema,
};
