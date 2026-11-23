import { mailMessageSummarySchema } from '@shared/mail/mail-message-summary-schema';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { ZodSafeParseResult } from 'zod';

import type { SqliteRow } from '../../storage/sqlite-row';
import type { MessageRow } from './message-row';
import { messageRowSchema } from './message-row-schema';

/**
 * Turns cached rows back into summaries. A row that no longer passes its check is dropped.
 */
export class MessageRowMapper {
  public toSummaries(rows: ReadonlyArray<SqliteRow>): ReadonlyArray<MailMessageSummary> {
    return rows.flatMap((row: SqliteRow): ReadonlyArray<MailMessageSummary> => {
      const summary: MailMessageSummary | undefined = this.toSummary(row);
      return summary === undefined ? [] : [summary];
    });
  }

  public toSummary(row: SqliteRow): MailMessageSummary | undefined {
    const checked: ZodSafeParseResult<MessageRow> = messageRowSchema.safeParse(row);
    if (!checked.success) {
      return undefined;
    }
    let to: unknown;
    try {
      to = JSON.parse(checked.data.toJson);
    } catch {
      return undefined;
    }
    const summary: ZodSafeParseResult<MailMessageSummary> = mailMessageSummarySchema.safeParse({
      accountId: checked.data.accountId,
      id: checked.data.id,
      folderId: checked.data.folderId,
      threadId: checked.data.threadId,
      from: { name: checked.data.fromName, address: checked.data.fromAddress },
      to,
      subject: checked.data.subject,
      preview: checked.data.preview,
      receivedAt: checked.data.receivedAt,
      isRead: checked.data.isRead !== 0,
      isFlagged: checked.data.isFlagged !== 0,
      hasAttachments: checked.data.hasAttachments !== 0,
      ...(checked.data.category === null ? {} : { category: checked.data.category }),
    });
    return summary.success ? summary.data : undefined;
  }
}
