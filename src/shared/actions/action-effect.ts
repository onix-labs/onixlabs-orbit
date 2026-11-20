/**
 * What an action does to the world. Decides whether an agent may run it without the user.
 */
export enum ActionEffect {
  /** Only looks: reads mail, lists events. */
  Read = 'read',
  /** Changes Orbit's own data in a way the user can undo: creates a to-do, drafts a note. */
  Change = 'change',
  /** Sends something on the user's behalf: an email, a reply to an invitation. */
  Send = 'send',
  /** Deletes something. */
  Delete = 'delete',
  /** Books something: accepts a meeting, creates an event with other people. */
  Book = 'book',
  /** Pays for something. */
  Pay = 'pay',
  /** Shares something with other people. */
  Share = 'share',
}
