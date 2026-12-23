import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { NewProfileRequest } from '@shared/browser/profiles/new-profile-request';
import type { ProfileChangeResult } from '@shared/browser/profiles/profile-change-result';
import type { ProfileRequest } from '@shared/browser/profiles/profile-request';
import type { ProfilesState } from '@shared/browser/profiles/profiles-state';
import {
  createProfileContract,
  listProfilesContract,
  openProfileWindowContract,
  removeProfileContract,
  updateProfileContract,
} from '@shared/ipc/contracts/profile-contracts';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { BrowserProfiles } from './browser-profiles';
import type { ProfileWindows } from './profile-windows';

/** More profiles than anyone keeps; each holds a session of its own open. */
const mostProfiles: number = 20;

/**
 * Lists, makes, changes and deletes the browser's profiles, and opens windows in them. A window
 * can't delete the profile it is in, so there is always somewhere to come back to.
 */
export class ProfileHandlers {
  private readonly removing: Set<string> = new Set<string>();

  public constructor(
    private readonly profiles: Pick<BrowserProfiles, 'list' | 'has' | 'create' | 'update' | 'remove'>,
    private readonly windows: ProfileWindows,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listProfilesContract, async (_request: undefined, sender: IpcInvocation): Promise<ProfilesState> =>
      Promise.resolve(this.state(sender)),
    );
    registry.handle(
      createProfileContract,
      async (request: NewProfileRequest, sender: IpcInvocation): Promise<ProfileChangeResult> =>
        this.create(request, sender),
    );
    registry.handle(
      updateProfileContract,
      async (profile: BrowserProfile, sender: IpcInvocation): Promise<ProfileChangeResult> =>
        this.update(profile, sender),
    );
    registry.handle(
      removeProfileContract,
      async (request: ProfileRequest, sender: IpcInvocation): Promise<ProfileChangeResult> =>
        this.remove(request.id, sender),
    );
    registry.handle(openProfileWindowContract, async (request: ProfileRequest): Promise<undefined> => {
      this.windows.openWindow(false, request.id);
      return Promise.resolve(undefined);
    });
  }

  private async create(request: NewProfileRequest, sender: IpcInvocation): Promise<ProfileChangeResult> {
    if (this.profiles.list.length >= mostProfiles) {
      return this.refuse(sender, `Orbit keeps up to ${String(mostProfiles)} profiles.`);
    }
    if (this.isNameTaken(request.name, undefined)) {
      return this.refuse(sender, `There is already a profile called “${request.name}”.`);
    }
    await this.profiles.create(request);
    return this.changed(sender);
  }

  private async update(profile: BrowserProfile, sender: IpcInvocation): Promise<ProfileChangeResult> {
    if (!this.profiles.has(profile.id)) {
      return this.refuse(sender, 'That profile has been deleted.');
    }
    if (this.isNameTaken(profile.name, profile.id)) {
      return this.refuse(sender, `There is already a profile called “${profile.name}”.`);
    }
    await this.profiles.update(profile);
    return this.changed(sender);
  }

  private async remove(id: string, sender: IpcInvocation): Promise<ProfileChangeResult> {
    if (id === defaultProfileId) {
      return this.refuse(sender, 'The first profile can’t be deleted.');
    }
    if (this.windows.profileOf(sender.senderId) === id) {
      return this.refuse(sender, 'This window is in that profile. Delete it from a window in another profile.');
    }
    if (!this.profiles.has(id) || this.removing.has(id)) {
      return { state: this.state(sender) };
    }
    this.removing.add(id);
    try {
      if (!(await this.windows.closeProfile(id))) {
        return this.refuse(sender, 'One of its windows is still open. Close it, then delete the profile.');
      }
      await this.profiles.remove(id);
    } finally {
      this.removing.delete(id);
    }
    return this.changed(sender);
  }

  private isNameTaken(name: string, except: string | undefined): boolean {
    return this.profiles.list.some(
      (profile: BrowserProfile): boolean => profile.id !== except && profile.name.toLowerCase() === name.toLowerCase(),
    );
  }

  private changed(sender: IpcInvocation): ProfileChangeResult {
    this.windows.tellProfiles();
    return { state: this.state(sender) };
  }

  private refuse(sender: IpcInvocation, problem: string): ProfileChangeResult {
    return { state: this.state(sender), problem };
  }

  private state(sender: IpcInvocation): ProfilesState {
    return { profiles: this.profiles.list, currentId: this.windows.profileOf(sender.senderId) };
  }
}
