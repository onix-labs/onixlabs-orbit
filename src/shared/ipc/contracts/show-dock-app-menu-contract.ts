import type { DockAppMenuCommand } from '../../dock/dock-app-menu-command';
import { dockAppMenuChoiceSchema } from '../../dock/dock-app-menu-choice-schema';
import type { DockAppRequest } from '../../dock/dock-app-request';
import { dockAppRequestSchema } from '../../dock/dock-app-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Shows a docked app's menu at the pointer, in the asking window's pop-up (it opens over the
 * page). Answers with the command chosen, or nothing.
 */
export const showDockAppMenuContract: InvokeContract<DockAppRequest, DockAppMenuCommand | undefined> = {
  channel: IpcChannel.DockShowAppMenu,
  request: dockAppRequestSchema,
  response: dockAppMenuChoiceSchema,
};
