import * as z from 'zod';
import type { ZodType } from 'zod';

import { mostCredentialLength } from './saved-login-schema';

/**
 * What a page's preload saw the user send from a sign-in form. Untrusted: the page could have put
 * anything there, so it is only ever offered for saving on the page's own site.
 */
export interface SignInSubmission {
  readonly username: string;
  readonly password: string;
}

/** Where a sign-in field the user moved into sits in the page, in CSS pixels from its top left. */
export interface SignInFieldBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Whether the form has a password field; a username-only step gets just the username. */
  readonly hasPassword: boolean;
}

/** A saved sign-in the user chose, for the preload to put into the field they are in. */
export interface SignInFill {
  readonly username: string;
  /** Left out for a username-only step. */
  readonly password?: string | undefined;
}

export const signInSubmissionSchema: ZodType<SignInSubmission> = z.strictObject({
  username: z.string().max(mostCredentialLength),
  password: z.string().min(1).max(mostCredentialLength),
});

const coordinate: z.ZodNumber = z.number().min(-100_000).max(100_000);

export const signInFieldBoxSchema: ZodType<SignInFieldBox> = z.strictObject({
  x: coordinate,
  y: coordinate,
  width: z.number().min(0).max(100_000),
  height: z.number().min(0).max(100_000),
  hasPassword: z.boolean(),
});

export const signInFillSchema: ZodType<SignInFill> = z.strictObject({
  username: z.string().max(mostCredentialLength),
  password: z.string().max(mostCredentialLength).optional(),
});
