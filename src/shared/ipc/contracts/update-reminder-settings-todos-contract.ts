import type { TodoReminderSettings } from '../../todos/todo-reminder-settings';
import { todoReminderSettingsSchema } from '../../todos/todo-reminder-settings-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes the reminders new to-dos get by default. To-dos already made keep theirs.
 */
export const updateReminderSettingsTodosContract: InvokeContract<TodoReminderSettings, TodoReminderSettings> = {
  channel: IpcChannel.TodosUpdateReminderSettings,
  request: todoReminderSettingsSchema,
  response: todoReminderSettingsSchema,
};
