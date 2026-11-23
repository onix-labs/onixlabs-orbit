/**
 * The columns of `mail_messages` (as `m`), aliased to {@link MessageRow}'s names.
 */
export const messageColumns: string = [
  'm.account_id AS accountId',
  'm.id AS id',
  'm.folder_id AS folderId',
  'm.thread_id AS threadId',
  'm.from_name AS fromName',
  'm.from_address AS fromAddress',
  'm.to_json AS toJson',
  'm.subject AS subject',
  'm.preview AS preview',
  'm.received_at AS receivedAt',
  'm.is_read AS isRead',
  'm.is_flagged AS isFlagged',
  'm.has_attachments AS hasAttachments',
  'm.category AS category',
].join(', ');
