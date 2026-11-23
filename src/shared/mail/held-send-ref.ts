/**
 * A message held for Undo, by its id in the outbox.
 */
export interface HeldSendRef {
  readonly heldId: number;
}
