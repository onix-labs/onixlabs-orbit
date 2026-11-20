/**
 * An outside service a to-do list can be linked to. A list is linked to one service at most.
 */
export enum TodoSyncService {
  /** Microsoft To Do, through Microsoft Graph. Microsoft is retiring it in 2027. */
  MicrosoftTodo = 'microsoft-todo',
  /** Apple Reminders on this Mac, through Apple's scripting bridge. Experimental. */
  AppleReminders = 'apple-reminders',
}
