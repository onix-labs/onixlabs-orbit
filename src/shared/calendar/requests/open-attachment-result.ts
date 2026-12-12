import type { EventAttachmentRisk } from '../models/event-attachment-risk';

/**
 * How opening an event's attachment went: opened, or held back for the reason named.
 */
export interface OpenAttachmentResult {
  readonly isOpened: boolean;
  readonly risk?: EventAttachmentRisk | undefined;
}
