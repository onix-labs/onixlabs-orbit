import { ActionEffect } from '../actions/action-effect';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks an {@link ActionEffect}.
 */
export const actionEffectSchema: ZodType<ActionEffect> = z.enum(ActionEffect);
