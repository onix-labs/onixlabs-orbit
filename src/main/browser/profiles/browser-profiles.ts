import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { NewProfileRequest } from '@shared/browser/profiles/new-profile-request';

import type { WebSessions } from '../../web/web-sessions';
import type { ProfileBrowsing } from './profile-browsing';
import type { ProfileBrowsingFactory } from './profile-browsing-factory';
import type { ProfileStore } from './profile-store';

/**
 * The browser's profiles and what each one browses with, kept for as long as the profile is.
 */
export class BrowserProfiles {
  private readonly browsing: Map<string, ProfileBrowsing> = new Map<string, ProfileBrowsing>();

  public constructor(
    private readonly store: ProfileStore,
    private readonly factory: Pick<ProfileBrowsingFactory, 'create'>,
    private readonly webSessions: WebSessions,
  ) {}

  /** Every profile, in the order they were made. */
  public get list(): ReadonlyArray<BrowserProfile> {
    return this.store.profiles;
  }

  /** The profile every Orbit has, whose sites docked apps share their answers with. */
  public get first(): ProfileBrowsing {
    return this.of(defaultProfileId);
  }

  public async load(): Promise<void> {
    await this.store.load();
    // In order, so the first profile's session is the first announced: docked apps copy its cookies.
    for (const profile of this.store.profiles) {
      this.browsing.set(profile.id, await this.factory.create(profile.id));
    }
  }

  public has(id: string): boolean {
    return this.browsing.has(id);
  }

  /**
   * What a profile browses with. Fails for a profile that isn't there, rather than handing back
   * another's.
   */
  public of(id: string): ProfileBrowsing {
    const found: ProfileBrowsing | undefined = this.browsing.get(id);
    if (found === undefined) {
      throw new Error('There is no such browser profile.');
    }
    return found;
  }

  public async create(request: NewProfileRequest): Promise<BrowserProfile> {
    const profile: BrowserProfile = await this.store.add(request);
    this.browsing.set(profile.id, await this.factory.create(profile.id));
    return profile;
  }

  public async update(profile: BrowserProfile): Promise<void> {
    await this.store.update(profile);
  }

  /**
   * Deletes a profile with all it holds: saved passwords, cookies and site data, then its rows and
   * itself. Its windows are already closed. A failure part way leaves the profile, to delete again.
   */
  public async remove(id: string): Promise<void> {
    if (id === defaultProfileId) {
      throw new Error('The first profile can’t be deleted.');
    }
    const gone: ProfileBrowsing = this.of(id);
    gone.recorder.stop();
    await gone.logins.clear();
    await Promise.all([gone.session.clearStorageData(), gone.session.clearCache(), gone.session.clearAuthCache()]);
    await this.store.remove(id);
    this.browsing.delete(id);
    this.webSessions.unregister(gone.session);
  }

  /** Records no more visits, as the app quits. */
  public stopRecording(): void {
    for (const browsing of this.browsing.values()) {
      browsing.recorder.stop();
    }
  }
}
