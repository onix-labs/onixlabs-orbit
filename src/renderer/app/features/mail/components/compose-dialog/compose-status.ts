/**
 * What the compose window is doing: waiting for the user, or waiting for the mail service.
 */
export enum ComposeStatus {
  Editing = 'editing',
  Sending = 'sending',
  Saving = 'saving',
}
