import type { SendOutcome } from './send-outcome';

/**
 * What became of a message sent, with what the window needs to undo or show it.
 */
export interface SendReceipt {
  readonly outcome: SendOutcome;
  /** Its id in the outbox, while Orbit holds it. */
  readonly heldId?: number | undefined;
  /** When it goes, in milliseconds. */
  readonly until?: number | undefined;
  /** Orbit holds it to send later (so Orbit must be running then), rather than the service. */
  readonly isHeldByOrbit?: boolean | undefined;
}
