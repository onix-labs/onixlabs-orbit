import { ActionEffect } from '../actions/action-effect';
import { z, type ZodType } from 'zod';

/**
 * Checks an {@link ActionEffect}.
 */
export const actionEffectSchema: ZodType<ActionEffect> = z.enum(ActionEffect);
