import * as z from 'zod';
import type { ZodType } from 'zod';

import { popupAnchorSchema } from '../popups/popup-anchor-schema';
import type { TabAnchorRequest } from './tab-anchor-request';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link TabAnchorRequest}.
 */
export const tabAnchorRequestSchema: ZodType<TabAnchorRequest> = z.strictObject({
  tabId: tabIdSchema,
  anchor: popupAnchorSchema,
});
