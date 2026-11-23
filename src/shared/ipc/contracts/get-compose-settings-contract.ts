import type { ComposeSettings } from '../../mail/compose-settings';
import { composeSettingsSchema } from '../../mail/compose-settings-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads how the user likes to write mail.
 */
export const getComposeSettingsContract: InvokeContract<EmptyRequest, ComposeSettings> = {
  channel: IpcChannel.MailGetComposeSettings,
  request: emptyRequestSchema,
  response: composeSettingsSchema,
};
