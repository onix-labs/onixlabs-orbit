import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionEffectSchema } from './action-effect-schema';
import { ActionPolicy } from './action-policy';
import type { ActionPolicyEntry } from './action-policy-entry';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks an {@link ActionPolicyEntry}.
 */
export const actionPolicyEntrySchema: ZodType<ActionPolicyEntry> = z.object({
  name: z.string(),
  part: orbitPartNameSchema,
  title: z.string(),
  description: z.string(),
  effect: actionEffectSchema,
  policy: z.enum(ActionPolicy),
  isDefault: z.boolean(),
  isLocked: z.boolean(),
});
