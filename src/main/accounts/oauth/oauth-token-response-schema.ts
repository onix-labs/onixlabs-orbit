import * as z from 'zod';
import type { ZodType } from 'zod';

import { camelCaseKeys } from '../../net/camel-case-keys';
import type { OAuthTokenResponseDto } from './oauth-token-response-dto';

/**
 * Checks an {@link OAuthTokenResponseDto}. Some providers send `expires_in` as a string.
 */
export const oauthTokenResponseSchema: ZodType<OAuthTokenResponseDto> = z.preprocess(
  camelCaseKeys,
  z.object({
    accessToken: z.string().min(1).max(16_384),
    tokenType: z.string().max(64),
    expiresIn: z.coerce.number().int().positive(),
    refreshToken: z.string().min(1).max(16_384).optional(),
    scope: z.string().max(4096).optional(),
    idToken: z.string().max(16_384).optional(),
  }),
);
