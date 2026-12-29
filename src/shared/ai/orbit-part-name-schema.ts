import { OrbitPartName } from '../actions/orbit-part-name';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks an {@link OrbitPartName}.
 */
export const orbitPartNameSchema: ZodType<OrbitPartName> = z.enum(OrbitPartName);
