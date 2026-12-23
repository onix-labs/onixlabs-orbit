import type { BrowserProfile } from '../../browser/profiles/browser-profile';
import type { NewProfileRequest } from '../../browser/profiles/new-profile-request';
import type { ProfileChangeResult } from '../../browser/profiles/profile-change-result';
import type { ProfileRequest } from '../../browser/profiles/profile-request';
import {
  browserProfileSchema,
  newProfileRequestSchema,
  profileChangeResultSchema,
  profileRequestSchema,
  profilesStateSchema,
} from '../../browser/profiles/profile-schemas';
import type { ProfilesState } from '../../browser/profiles/profiles-state';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyResponse } from '../empty-response';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EventContract } from '../event-contract';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** The browser's profiles, and the asking window's own. */
export const listProfilesContract: InvokeContract<EmptyRequest, ProfilesState> = {
  channel: IpcChannel.BrowserListProfiles,
  request: emptyRequestSchema,
  response: profilesStateSchema,
};

/** Makes a profile, with nothing in it. */
export const createProfileContract: InvokeContract<NewProfileRequest, ProfileChangeResult> = {
  channel: IpcChannel.BrowserCreateProfile,
  request: newProfileRequestSchema,
  response: profileChangeResultSchema,
};

/** Renames or recolours a profile. */
export const updateProfileContract: InvokeContract<BrowserProfile, ProfileChangeResult> = {
  channel: IpcChannel.BrowserUpdateProfile,
  request: browserProfileSchema,
  response: profileChangeResultSchema,
};

/** Deletes a profile and everything in it, closing its windows. The user has already been asked. */
export const removeProfileContract: InvokeContract<ProfileRequest, ProfileChangeResult> = {
  channel: IpcChannel.BrowserRemoveProfile,
  request: profileRequestSchema,
  response: profileChangeResultSchema,
};

/** Opens a new window in a profile. */
export const openProfileWindowContract: InvokeContract<ProfileRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserOpenProfileWindow,
  request: profileRequestSchema,
  response: emptyResponseSchema,
};

/** Tells each window the profiles (and its own) when one is made, changed or deleted. */
export const profilesChangedContract: EventContract<ProfilesState> = {
  channel: IpcChannel.BrowserProfilesChanged,
  payload: profilesStateSchema,
};
