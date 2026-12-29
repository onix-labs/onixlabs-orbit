import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTabId } from './is-tab-id';
import type { TabId } from './tab-id';

/**
 * Checks a {@link TabId}.
 */
export const tabIdSchema: ZodType<TabId> = z.custom<TabId>(isTabId, { message: 'Not a tab id.' });
