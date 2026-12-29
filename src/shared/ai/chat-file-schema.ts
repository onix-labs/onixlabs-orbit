import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ChatFile } from './chat-file';
import { ChatFileKind } from './chat-file-kind';

/**
 * Checks a {@link ChatFile} as it is kept with a message. What a window may send is checked by
 * `questionFileSchema`.
 */
export const chatFileSchema: ZodType<ChatFile> = z.object({
  kind: z.enum(ChatFileKind),
  name: z.string(),
  mediaType: z.string(),
  content: z.string(),
});
