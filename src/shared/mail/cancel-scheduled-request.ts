/**
 * Takes back a message set to send later; kept as an unsent message to edit, or thrown away.
 */
export interface CancelScheduledRequest {
  readonly id: string;
  readonly keepAsDraft: boolean;
}
