import * as z from 'zod';
import type { ZodType } from 'zod';

import { popupAnchorSchema } from '../popups/popup-anchor-schema';
import type { AnchorRequest } from './anchor-request';

/**
 * Checks an {@link AnchorRequest}.
 */
export const anchorRequestSchema: ZodType<AnchorRequest> = z.strictObject({ anchor: popupAnchorSchema });
