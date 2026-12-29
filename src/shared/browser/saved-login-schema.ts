import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PasswordImportResult } from './password-import-result';
import type { PasswordReveal } from './password-reveal';
import type { SavedLogin } from './saved-login';
import type { SavedLoginChange } from './saved-login-change';
import type { SavedLoginRequest } from './saved-login-request';

/** The longest username or password Orbit keeps. */
export const mostCredentialLength: number = 1000;

/** Checks a {@link SavedLogin}. */
export const savedLoginSchema: ZodType<SavedLogin> = z.strictObject({
  id: z.uuid(),
  origin: z.string().max(2048),
  username: z.string().max(mostCredentialLength),
  lastUsedAt: z.number().optional(),
});

/** Checks a list of {@link SavedLogin}s. */
export const savedLoginsSchema: ZodType<ReadonlyArray<SavedLogin>> = z.array(savedLoginSchema).max(100_000);

/** Checks a {@link SavedLoginRequest}. */
export const savedLoginRequestSchema: ZodType<SavedLoginRequest> = z.strictObject({
  id: z.uuid(),
});

/** Checks a {@link SavedLoginChange}. */
export const savedLoginChangeSchema: ZodType<SavedLoginChange> = z.strictObject({
  id: z.uuid(),
  username: z.string().max(mostCredentialLength),
  password: z.string().min(1).max(mostCredentialLength).optional(),
});

/** Checks a {@link PasswordReveal}. */
export const passwordRevealSchema: ZodType<PasswordReveal> = z.strictObject({
  password: z.string().max(mostCredentialLength).optional(),
  refusal: z.string().max(500).optional(),
});

/** Checks a {@link PasswordImportResult}. */
export const passwordImportResultSchema: ZodType<PasswordImportResult> = z.strictObject({
  isCancelled: z.boolean(),
  imported: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
});
