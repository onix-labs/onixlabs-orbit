import { getReminderSettingsTodosContract } from '@shared/ipc/contracts/get-reminder-settings-todos-contract';
import { updateReminderSettingsTodosContract } from '@shared/ipc/contracts/update-reminder-settings-todos-contract';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';

import type { IpcRegistry } from '../ipc/ipc-registry';
import type { TodoSettingsStore } from './todo-settings-store';

/**
 * Answers the to-dos settings in Settings › To-dos.
 */
export class TodoSettingsHandlers {
  public constructor(private readonly settings: TodoSettingsStore) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getReminderSettingsTodosContract, async (): Promise<TodoReminderSettings> =>
      Promise.resolve(this.settings.reminders),
    );
    registry.handle(
      updateReminderSettingsTodosContract,
      async (settings: TodoReminderSettings): Promise<TodoReminderSettings> => this.settings.saveReminders(settings),
    );
  }
}
