import * as z from 'zod';

/**
 * Checks a docked app's home address: an ordinary web page.
 */
export const dockHomeUrlSchema: z.ZodURL = z.url({ protocol: /^https?$/ }).max(2048);
