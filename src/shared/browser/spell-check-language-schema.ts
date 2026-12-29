import * as z from 'zod';

/**
 * Checks a spell-check language's name, as Electron gives it (`en`, `en-GB`, `pt-BR`).
 */
export const spellCheckLanguageSchema: z.ZodString = z
  .string()
  .max(16)
  .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/);
