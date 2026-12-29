import * as z from 'zod';
import type { ZodType } from 'zod';

import { isAllowedBaseUrl } from './is-allowed-base-url';

/**
 * Checks a base URL the user typed (see {@link isAllowedBaseUrl}).
 */
export const baseUrlSchema: ZodType<string> = z
  .string()
  .trim()
  .max(2048)
  .refine(isAllowedBaseUrl, { message: 'Use an HTTPS address, or HTTP only to this computer.' });
