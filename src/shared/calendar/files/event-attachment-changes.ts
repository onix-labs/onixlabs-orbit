import type { EventAttachment } from '../models/event-attachment';
import type { StagedEventFileId } from './staged-event-file-id';

/**
 * The files the user added to an event or removed from it in the event window (Outlook only).
 */
export interface EventAttachmentChanges {
  /** Files staged in the main process, to attach. */
  readonly add: ReadonlyArray<StagedEventFileId>;
  /** The event's attachments to remove, as they were listed. */
  readonly remove: ReadonlyArray<EventAttachment>;
}
