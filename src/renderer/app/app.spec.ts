import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { OptionalPart } from '@shared/models/optional-part';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../testing/host-element';

import { App } from './app';
import { OrbitBridge } from './core/platform/orbit-bridge';
import { PreviewOrbitBridge } from './core/platform/preview-orbit-bridge';
import { SettingsState } from './core/settings/settings-state';
import { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';
import { AssistantPanelRequests } from './shared/parts/assistant-panel-requests';

async function settle(fixture: ComponentFixture<App>): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
  await fixture.whenStable();
}

describe('App', (): void => {
  let fixture: ComponentFixture<App>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
  });

  it('shows a link to every part of Orbit, and the menu for the rest', (): void => {
    const element: HTMLElement = hostElement(fixture);
    for (const part of ['browser', 'mail', 'calendar', 'todos', 'notes', 'assistant']) {
      expect(element.querySelector(`[data-testid="part-${part}"]`)).not.toBeNull();
    }
    expect(element.querySelector('[data-testid="sidebar-menu"]')).not.toBeNull();
  });

  it('leaves out the parts hidden in settings', async (): Promise<void> => {
    await TestBed.inject(SettingsState).start();
    await TestBed.inject(SettingsState).update({ hiddenParts: [OptionalPart.Mail, OptionalPart.Notes] });
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.querySelector('[data-testid="part-mail"]')).toBeNull();
    expect(element.querySelector('[data-testid="part-notes"]')).toBeNull();
    expect(element.querySelector('[data-testid="part-calendar"]')).not.toBeNull();
  });

  it('names each link for screen readers', (): void => {
    const element: HTMLElement = hostElement(fixture);
    const mail: Element | null = element.querySelector('[data-testid="part-mail"]');
    expect(mail?.getAttribute('aria-label')).toBe('Mail');
  });

  it('opens the assistant beside the part when a part asks, and closes it again', async (): Promise<void> => {
    await TestBed.inject(SettingsState).start();
    expect(hostElement(fixture).querySelector('[data-testid="assistant-panel"]')).toBeNull();

    TestBed.inject(AssistantPanelRequests).ask(OrbitPartName.Mail, undefined);
    await settle(fixture);

    expect(hostElement(fixture).querySelector('[data-testid="assistant-panel"]')).not.toBeNull();
    hostElement(fixture).querySelector<HTMLElement>('[data-testid="assistant-panel-close"]')?.click();
    await settle(fixture);
    expect(hostElement(fixture).querySelector('[data-testid="assistant-panel"]')).toBeNull();
  });
});

describe('App over Settings', (): void => {
  it('hides the sidebar and its toggle while Settings shows, and brings them back after', async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'browser', children: [] },
          { path: 'settings', children: [] },
        ]),
        { provide: OrbitBridge, useValue: new PreviewOrbitBridge() },
      ],
    });
    await TestBed.inject(SettingsState).start();
    const fixture: ComponentFixture<App> = TestBed.createComponent(App);
    const router: Router = TestBed.inject(Router);
    const shell: () => Element | null = (): Element | null => hostElement(fixture).querySelector('.shell');
    const toggle: () => Element | null = (): Element | null =>
      hostElement(fixture).querySelector('[data-testid="side-strip-toggle"]');

    await router.navigateByUrl('/settings?section=accounts');
    await settle(fixture);
    expect(shell()?.classList.contains('shell--side-hidden')).toBe(true);
    expect(toggle()).toBeNull();

    await router.navigateByUrl('/browser');
    await settle(fixture);
    expect(shell()?.classList.contains('shell--side-hidden')).toBe(false);
    expect(toggle()).not.toBeNull();
  });

  it('never shows the sidebar on the way in to the setup wizard', async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'setup', children: [] }]),
        { provide: OrbitBridge, useValue: new PreviewOrbitBridge() },
      ],
    });
    await TestBed.inject(SettingsState).update({ isSetupDone: false });
    const fixture: ComponentFixture<App> = TestBed.createComponent(App);
    const isHidden: () => boolean | undefined = (): boolean | undefined =>
      hostElement(fixture).querySelector('.shell')?.classList.contains('shell--side-hidden');

    await fixture.whenStable();
    expect(isHidden()).toBe(true);
    await TestBed.inject(Router).navigateByUrl('/setup');
    await settle(fixture);
    expect(isHidden()).toBe(true);
  });

  it('keeps the media player in the title strip while Settings shows', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'settings', children: [] }]), { provide: OrbitBridge, useValue: bridge }],
    });
    await TestBed.inject(SettingsState).start();
    const fixture: ComponentFixture<App> = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/settings?section=accounts');
    bridge.media.show({
      track: {
        kind: NowPlayingSourceKind.App,
        title: 'Song',
        artist: '',
        artworkUrl: undefined,
        iconUrl: undefined,
        isPlaying: true,
        isMuted: false,
        canGoNext: false,
        canGoPrevious: false,
      },
    });
    await settle(fixture);

    expect(
      hostElement(fixture).querySelector('.title-strip__end [data-testid="media-show"]')?.getAttribute('title'),
    ).toBe('Song');
  });
});
