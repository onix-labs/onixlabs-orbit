import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { NewProfileRequest } from '@shared/browser/profiles/new-profile-request';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import {
  createProfileContract,
  listProfilesContract,
  openProfileWindowContract,
  removeProfileContract,
  updateProfileContract,
} from '@shared/ipc/contracts/profile-contracts';
import type { IpcChannel } from '@shared/ipc/ipc-channel';
import type { PageChannel } from '@shared/ipc/page-channel';
import { beforeEach, describe, expect, it } from 'vitest';

import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcListener } from '../../ipc/ipc-listener';
import { IpcMainPort } from '../../ipc/ipc-main-port';
import type { PageMessageListener } from '../../ipc/page-message-listener';
import type { PageQuestionListener } from '../../ipc/page-question-listener';
import { IpcRegistry } from '../../ipc/ipc-registry';
import { TrustedSenderPolicy } from '../../ipc/trusted-sender-policy';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { ProfileHandlers } from './profile-handlers';
import type { ProfileWindows } from './profile-windows';

const app: IpcInvocation = { senderId: 1, senderUrl: 'app://orbit/', isTopFrame: true };
const personal: BrowserProfile = { id: defaultProfileId, name: 'Personal', color: ProfileColor.Blue };
const work: BrowserProfile = { id: 'work', name: 'Work', color: ProfileColor.Coral };

class FakeProfiles {
  public list: Array<BrowserProfile> = [personal, work];

  public has(id: string): boolean {
    return this.list.some((profile: BrowserProfile): boolean => profile.id === id);
  }

  public async create(request: NewProfileRequest): Promise<BrowserProfile> {
    const profile: BrowserProfile = { id: `p${String(this.list.length)}`, ...request };
    this.list.push(profile);
    return Promise.resolve(profile);
  }

  public async update(changed: BrowserProfile): Promise<void> {
    this.list = this.list.map((profile: BrowserProfile): BrowserProfile =>
      profile.id === changed.id ? changed : profile,
    );
    await Promise.resolve();
  }

  public async remove(id: string): Promise<void> {
    this.list = this.list.filter((profile: BrowserProfile): boolean => profile.id !== id);
    await Promise.resolve();
  }
}

class FakeWindows implements ProfileWindows {
  public current: string = defaultProfileId;
  public closes: boolean = true;
  public told: number = 0;
  public readonly closed: Array<string> = [];
  public readonly opened: Array<string> = [];

  public profileOf(): string {
    return this.current;
  }

  public openWindow(_isPrivate: boolean, profileId: string): void {
    this.opened.push(profileId);
  }

  public async closeProfile(profileId: string): Promise<boolean> {
    this.closed.push(profileId);
    return Promise.resolve(this.closes);
  }

  public tellProfiles(): void {
    this.told++;
  }
}

class MemoryIpcMainPort extends IpcMainPort {
  private readonly listeners: Map<IpcChannel, IpcListener> = new Map<IpcChannel, IpcListener>();

  public handle(channel: IpcChannel, listener: IpcListener): void {
    this.listeners.set(channel, listener);
  }

  public listen(_channel: PageChannel, _listener: PageMessageListener): void {
    // Profiles listen to no web pages.
  }

  public answer(_channel: PageChannel, _listener: PageQuestionListener): void {
    // Profiles answer no web pages.
  }

  public async invoke(channel: IpcChannel, payload?: unknown, sender: IpcInvocation = app): Promise<unknown> {
    return this.listeners.get(channel)?.(sender, payload);
  }
}

describe('ProfileHandlers', (): void => {
  let profiles: FakeProfiles;
  let windows: FakeWindows;
  let port: MemoryIpcMainPort;

  beforeEach((): void => {
    profiles = new FakeProfiles();
    windows = new FakeWindows();
    port = new MemoryIpcMainPort();
    new ProfileHandlers(profiles, windows).register(
      new IpcRegistry(port, new TrustedSenderPolicy(['app://orbit']), createSilentLogger()),
    );
  });

  it('lists the profiles with the asking window’s own', async (): Promise<void> => {
    windows.current = 'work';
    expect(await port.invoke(listProfilesContract.channel)).toMatchObject({
      value: { profiles: [personal, work], currentId: 'work' },
    });
  });

  it('makes a profile and tells every window', async (): Promise<void> => {
    await port.invoke(createProfileContract.channel, { name: ' Home ', color: ProfileColor.Teal });
    expect(profiles.list.at(-1)).toMatchObject({ name: 'Home', color: ProfileColor.Teal });
    expect(windows.told).toBe(1);
  });

  it('refuses a name already taken, a profile that has gone, and more than it keeps', async (): Promise<void> => {
    expect(await port.invoke(createProfileContract.channel, { name: 'WORK', color: ProfileColor.Teal })).toMatchObject({
      value: { problem: 'There is already a profile called “WORK”.' },
    });
    expect(await port.invoke(updateProfileContract.channel, { ...work, name: 'personal' })).toMatchObject({
      value: { problem: 'There is already a profile called “personal”.' },
    });
    expect(await port.invoke(updateProfileContract.channel, { ...work, id: 'gone', name: 'New' })).toMatchObject({
      value: { problem: 'That profile has been deleted.' },
    });
    while (profiles.list.length < 20) {
      await profiles.create({ name: `More ${String(profiles.list.length)}`, color: ProfileColor.Teal });
    }
    expect(
      await port.invoke(createProfileContract.channel, { name: 'One more', color: ProfileColor.Teal }),
    ).toMatchObject({ value: { problem: 'Orbit keeps up to 20 profiles.' } });
    expect(windows.told).toBe(0);
  });

  it('closes a profile’s windows, then deletes it', async (): Promise<void> => {
    await port.invoke(removeProfileContract.channel, { id: 'work' });
    expect(windows.closed).toEqual(['work']);
    expect(profiles.list).toEqual([personal]);
    expect(windows.told).toBe(1);
  });

  it('keeps the profile when one of its windows stays open', async (): Promise<void> => {
    windows.closes = false;
    expect(await port.invoke(removeProfileContract.channel, { id: 'work' })).toMatchObject({
      value: { problem: 'One of its windows is still open. Close it, then delete the profile.' },
    });
    expect(profiles.list).toHaveLength(2);
  });

  it('never deletes the first profile, or the one the asking window is in', async (): Promise<void> => {
    await port.invoke(removeProfileContract.channel, { id: defaultProfileId });
    windows.current = 'work';
    await port.invoke(removeProfileContract.channel, { id: 'work' });
    expect(windows.closed).toEqual([]);
    expect(profiles.list).toHaveLength(2);
  });

  it('opens a window in a profile, and answers web pages nothing', async (): Promise<void> => {
    await port.invoke(openProfileWindowContract.channel, { id: 'work' });
    expect(windows.opened).toEqual(['work']);
    const page: IpcInvocation = { senderId: 9, senderUrl: 'https://site.example/', isTopFrame: true };
    expect(JSON.stringify(await port.invoke(listProfilesContract.channel, undefined, page))).not.toContain('Personal');
    await port.invoke(removeProfileContract.channel, { id: 'work' }, page);
    expect(profiles.list).toHaveLength(2);
  });
});
