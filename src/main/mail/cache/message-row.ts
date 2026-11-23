/**
 * A row of `mail_messages`, read with camelCase aliases.
 */
export interface MessageRow {
  readonly accountId: string;
  readonly id: string;
  readonly folderId: string;
  readonly threadId: string;
  readonly fromName: string;
  readonly fromAddress: string;
  readonly toJson: string;
  readonly subject: string;
  readonly preview: string;
  readonly receivedAt: string;
  readonly isRead: number;
  readonly isFlagged: number;
  readonly hasAttachments: number;
  readonly category: string | null;
}
