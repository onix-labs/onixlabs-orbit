/** A message both fake services keep, so their searches can be compared. */
export interface SearchTestMessage {
  readonly id: string;
  readonly fromName: string;
  readonly fromAddress: string;
  readonly toAddress: string;
  readonly subject: string;
  readonly text: string;
  /** ISO date and time in UTC. */
  readonly receivedAt: string;
  readonly isRead: boolean;
  readonly isFlagged: boolean;
  readonly hasAttachment: boolean;
}
