/**
 * What an agent may do with one action without asking.
 */
export enum ActionPolicy {
  /** Runs without asking. Never allowed for actions that send, delete, book, pay or share. */
  Allow = 'allow',
  /** Asks the user each time. */
  Ask = 'ask',
  /** Never runs. */
  Deny = 'deny',
}
