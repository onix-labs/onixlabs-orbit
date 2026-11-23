import type { ComposeSettings } from '../../mail/compose-settings';
import { composeSettingsSchema } from '../../mail/compose-settings-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps how the user likes to write mail.
 */
export const saveComposeSettingsContract: InvokeContract<ComposeSettings, boolean> = {
  channel: IpcChannel.MailSaveComposeSettings,
  request: composeSettingsSchema,
  response: doneSchema,
};
