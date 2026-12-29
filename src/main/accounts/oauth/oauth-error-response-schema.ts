import * as z from 'zod';
import type { ZodType } from 'zod';

import { camelCaseKeys } from '../../net/camel-case-keys';
import type { OAuthErrorResponseDto } from './oauth-error-response-dto';

/**
 * Checks an {@link OAuthErrorResponseDto}.
 */
export const oauthErrorResponseSchema: ZodType<OAuthErrorResponseDto> = z.preprocess(
  camelCaseKeys,
  z.object({
    error: z.string().max(256),
    errorDescription: z.string().max(4096).optional(),
  }),
);
