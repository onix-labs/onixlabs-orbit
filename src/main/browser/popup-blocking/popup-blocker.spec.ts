import { beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { UserActivations } from '../app-links/user-activations';
import { MemoryPopupSites } from './memory-popup-sites';
import { PopupBlocker } from './popup-blocker';
import { PopupNotifier } from './popup-notifier';

const page: number = 4;

class FakeNotifier extends PopupNotifier {
  public answer: boolean = false;
  public readonly told: Array<string> = [];
  public readonly opened: Array<string> = [];
  public held: Promise<void> | undefined = undefined;

  public async blocked(_contentsId: number, site: string): Promise<boolean> {
    this.told.push(site);
    await this.held;
    return this.answer;
  }

  public open(_contentsId: number, url: string): void {
    this.opened.push(url);
  }
}

async function settle(): Promise<void> {
  for (let index: number = 0; index < 5; index++) {
    await Promise.resolve();
  }
}

describe('PopupBlocker', (): void => {
  let time: number;
  let activations: UserActivations;
  let sites: MemoryPopupSites;
  let notifier: FakeNotifier;
  let blocker: PopupBlocker;

  beforeEach((): void => {
    time = 0;
    activations = new UserActivations((): number => time);
    sites = new MemoryPopupSites();
    notifier = new FakeNotifier();
    blocker = new PopupBlocker(activations, sites, notifier, createSilentLogger());
  });

  it('lets a pop-up a click opens through, sign-in windows included', (): void => {
    activations.record(page);
    expect(blocker.mayOpen(page, 'https://shop.example/', 'https://accounts.example/sign-in')).toBe(true);
    // A click opening two windows (a sign-in and its helper) opens both.
    expect(blocker.mayOpen(page, 'https://shop.example/', 'https://accounts.example/other')).toBe(true);
    expect(notifier.told).toEqual([]);
  });

  it('blocks a pop-up with no click, and tells the user once', async (): Promise<void> => {
    expect(blocker.mayOpen(page, 'https://ads.example/', 'https://ads.example/win')).toBe(false);
    expect(blocker.mayOpen(page, 'https://ads.example/', 'https://ads.example/win2')).toBe(false);
    await settle();
    expect(notifier.told).toEqual(['ads.example']);
    expect(notifier.opened).toEqual([]);
  });

  it('blocks a pop-up long after the click', (): void => {
    activations.record(page);
    time = 10_000;
    expect(blocker.mayOpen(page, 'https://ads.example/', 'https://ads.example/win')).toBe(false);
  });

  it('opens the pop-up and lets the site open more once the user always allows it', async (): Promise<void> => {
    notifier.answer = true;
    expect(blocker.mayOpen(page, 'https://chat.example/', 'https://chat.example/call')).toBe(false);
    await settle();
    expect(notifier.opened).toEqual(['https://chat.example/call']);
    expect(blocker.mayOpen(page, 'https://chat.example/', 'https://chat.example/again')).toBe(true);
    expect(blocker.mayOpen(page, 'https://other.example/', 'https://other.example/win')).toBe(false);
  });

  it('blocks pop-ups from a page that is no website', (): void => {
    expect(blocker.mayOpen(page, 'about:blank', 'https://ads.example/')).toBe(false);
  });
});
