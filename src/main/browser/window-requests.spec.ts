import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { describe, expect, it } from 'vitest';

import type { SavedWindow } from './session/saved-window';
import type { WindowRequest } from './window-request';
import { WindowRequests } from './window-requests';

function savedWindow(url: string): SavedWindow {
  return { placement: undefined, tabs: [{ url, title: url, isPinned: false }], activeIndex: 0, lock: undefined };
}

describe('WindowRequests', (): void => {
  it('gives two windows opened back to back their own address and privacy', (): void => {
    const requests: WindowRequests = new WindowRequests();
    requests.adopt(1);
    // Both requests are made before either window is announced, as two quick opens can be.
    requests.prepare(2, {
      isPrivate: true,
      profileId: defaultProfileId,
      url: 'https://private.example/',
      saved: undefined,
    });
    requests.prepare(3, {
      isPrivate: false,
      profileId: defaultProfileId,
      url: 'https://ordinary.example/',
      saved: undefined,
    });

    const third: WindowRequest = requests.adopt(3);
    const second: WindowRequest = requests.adopt(2);

    expect(second).toEqual({
      isPrivate: true,
      profileId: defaultProfileId,
      url: 'https://private.example/',
      saved: undefined,
    });
    expect(third).toEqual({
      isPrivate: false,
      profileId: defaultProfileId,
      url: 'https://ordinary.example/',
      saved: undefined,
    });
    expect(requests.take(2).isPrivate).toBe(true);
    expect(requests.take(3).isPrivate).toBe(false);
  });

  it('restores the first saved window into the window the app opens at launch', (): void => {
    const requests: WindowRequests = new WindowRequests();
    requests.start([savedWindow('https://a.example/'), savedWindow('https://b.example/')]);

    expect(requests.adopt(1).saved).toEqual(savedWindow('https://a.example/'));
    expect(requests.hasSavedWindows).toBe(true);
  });

  it('never hands a saved window to a window opened during the restore', (): void => {
    const requests: WindowRequests = new WindowRequests();
    requests.start([savedWindow('https://a.example/'), savedWindow('https://b.example/')]);
    requests.adopt(1);
    // The restore opens the second saved window; meanwhile the user opens a private window and
    // the calendar opens one of its own.
    requests.prepare(2, { isPrivate: false, profileId: defaultProfileId, url: undefined, saved: requests.nextSaved() });
    requests.prepare(3, { isPrivate: true, profileId: defaultProfileId, url: undefined, saved: undefined });

    const calendar: WindowRequest = requests.adopt(4);
    const privateWindow: WindowRequest = requests.adopt(3);
    const restored: WindowRequest = requests.adopt(2);

    expect(calendar).toEqual({ isPrivate: false, profileId: defaultProfileId, url: undefined, saved: undefined });
    expect(privateWindow).toEqual({ isPrivate: true, profileId: defaultProfileId, url: undefined, saved: undefined });
    expect(restored.saved).toEqual(savedWindow('https://b.example/'));
    expect(requests.hasSavedWindows).toBe(false);
  });

  it('hands a request over once', (): void => {
    const requests: WindowRequests = new WindowRequests();
    requests.prepare(5, { isPrivate: true, profileId: defaultProfileId, url: 'https://a.example/', saved: undefined });

    expect(requests.take(5).isPrivate).toBe(true);
    expect(requests.take(5)).toEqual({
      isPrivate: false,
      profileId: defaultProfileId,
      url: undefined,
      saved: undefined,
    });
  });

  it('forgets a window that closed before asking for its tabs', (): void => {
    const requests: WindowRequests = new WindowRequests();
    requests.prepare(6, { isPrivate: true, profileId: defaultProfileId, url: undefined, saved: undefined });
    requests.forget(6);

    expect(requests.take(6).isPrivate).toBe(false);
  });

  it('restores a window into the profile it was in, and drops those of a deleted profile', (): void => {
    const requests: WindowRequests = new WindowRequests();
    requests.start([
      { ...savedWindow('https://a.example/'), profileId: 'work' },
      { ...savedWindow('https://b.example/'), profileId: 'gone' },
    ]);
    expect(requests.adopt(1).profileId).toBe('work');
    expect(requests.profileOf(1)).toBe('work');
    requests.forgetProfile('gone');
    expect(requests.hasSavedWindows).toBe(false);
  });
});
