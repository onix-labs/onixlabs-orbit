import * as z from 'zod';
import type { ZodType } from 'zod';

import type { UndoLinksRenamedRequest } from './undo-links-renamed-request';

/**
 * Checks an {@link UndoLinksRenamedRequest}.
 */
export const undoLinksRenamedRequestSchema: ZodType<UndoLinksRenamedRequest> = z.strictObject({
  renameId: z.uuid(),
});
