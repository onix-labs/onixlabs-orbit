import * as z from 'zod';
import type { ZodType } from 'zod';

import { camelCaseKeys } from '../../net/camel-case-keys';
import type { IdTokenClaims } from './id-token-claims';

/**
 * Checks {@link IdTokenClaims}.
 */
export const idTokenClaimsSchema: ZodType<IdTokenClaims> = z.preprocess(
  camelCaseKeys,
  z.object({
    sub: z.string().min(1).max(256),
    email: z.string().max(320).optional(),
    preferredUsername: z.string().max(320).optional(),
    name: z.string().max(256).optional(),
  }),
);
