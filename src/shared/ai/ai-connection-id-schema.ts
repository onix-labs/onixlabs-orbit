import * as z from 'zod';
import type { ZodType } from 'zod';

import { isAiConnectionId } from './is-ai-connection-id';
import type { AiConnectionId } from './ai-connection-id';

/**
 * Checks a {@link AiConnectionId}.
 */
export const aiConnectionIdSchema: ZodType<AiConnectionId> = z.custom<AiConnectionId>(isAiConnectionId, {
  message: 'Not an AI connection id.',
});
