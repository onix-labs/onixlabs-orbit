import * as z from 'zod';
import type { ZodType } from 'zod';

import { eventAttachmentSchema } from '../models/event-attachment-schema';
import type { EventAttachmentChanges } from './event-attachment-changes';
import { stagedEventFileIdSchema } from './staged-event-file-id-schema';

/**
 * Checks {@link EventAttachmentChanges}.
 */
export const eventAttachmentChangesSchema: ZodType<EventAttachmentChanges> = z.strictObject({
  add: z.array(stagedEventFileIdSchema).max(20),
  remove: z.array(eventAttachmentSchema).max(100),
});
