import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BrowserProfile } from './browser-profile';
import type { NewProfileRequest } from './new-profile-request';
import type { ProfileChangeResult } from './profile-change-result';
import { ProfileColor } from './profile-color';
import type { ProfileRequest } from './profile-request';
import type { ProfilesState } from './profiles-state';

const idSchema: ZodType<string> = z.string().min(1).max(64);
const nameSchema: ZodType<string> = z.string().trim().min(1).max(40);

/** Checks a {@link BrowserProfile}. */
export const browserProfileSchema: ZodType<BrowserProfile> = z.strictObject({
  id: idSchema,
  name: nameSchema,
  color: z.enum(ProfileColor),
});

/** Checks a {@link NewProfileRequest}. */
export const newProfileRequestSchema: ZodType<NewProfileRequest> = z.strictObject({
  name: nameSchema,
  color: z.enum(ProfileColor),
});

/** Checks a {@link ProfileRequest}. */
export const profileRequestSchema: ZodType<ProfileRequest> = z.strictObject({ id: idSchema });

/** Checks a {@link ProfilesState}. */
export const profilesStateSchema: ZodType<ProfilesState> = z.strictObject({
  profiles: z.array(browserProfileSchema),
  currentId: idSchema,
});

/** Checks a {@link ProfileChangeResult}. */
export const profileChangeResultSchema: ZodType<ProfileChangeResult> = z.strictObject({
  state: profilesStateSchema,
  problem: z.string().optional(),
});
