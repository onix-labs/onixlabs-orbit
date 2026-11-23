import type { GraphAttachmentDto } from './graph-attachment-dto';
import type { GraphFlagDto } from './graph-flag-dto';
import type { GraphItemBodyDto } from './graph-item-body-dto';
import type { GraphRecipientDto } from './graph-recipient-dto';
import type { GraphRemovedDto } from './graph-removed-dto';

/**
 * Graph's `message`, with the properties Orbit selects. A delta query may send only some of them.
 */
export interface GraphMessageDto {
  readonly id: string;
  readonly conversationId?: string | null | undefined;
  readonly subject?: string | null | undefined;
  readonly bodyPreview?: string | null | undefined;
  readonly from?: GraphRecipientDto | null | undefined;
  readonly toRecipients?: ReadonlyArray<GraphRecipientDto> | null | undefined;
  readonly ccRecipients?: ReadonlyArray<GraphRecipientDto> | null | undefined;
  readonly replyTo?: ReadonlyArray<GraphRecipientDto> | null | undefined;
  readonly receivedDateTime?: string | null | undefined;
  readonly isRead?: boolean | null | undefined;
  readonly flag?: GraphFlagDto | null | undefined;
  readonly hasAttachments?: boolean | null | undefined;
  /** Outlook's Focused Inbox: `focused` or `other`. */
  readonly inferenceClassification?: string | null | undefined;
  readonly parentFolderId?: string | null | undefined;
  readonly body?: GraphItemBodyDto | null | undefined;
  readonly attachments?: ReadonlyArray<GraphAttachmentDto> | null | undefined;
  /** The message's internet headers, when asked for (for `List-Unsubscribe`). */
  readonly internetMessageHeaders?: ReadonlyArray<{ readonly name: string; readonly value: string }> | null | undefined;
  readonly '@removed'?: GraphRemovedDto | undefined;
}
