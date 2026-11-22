import type { TodoReminderSettings } from '../../todos/todo-reminder-settings';
import { todoReminderSettingsSchema } from '../../todos/todo-reminder-settings-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the reminders to-dos get by default.
 */
export const getReminderSettingsTodosContract: InvokeContract<EmptyRequest, TodoReminderSettings> = {
  channel: IpcChannel.TodosGetReminderSettings,
  request: emptyRequestSchema,
  response: todoReminderSettingsSchema,
};
