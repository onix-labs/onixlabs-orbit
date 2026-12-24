import { type Portal, TemplatePortal } from '@angular/cdk/portal';
import type { EmbeddedViewRef } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ColorScheme } from '@shared/models/color-scheme';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { TitleStripSlot } from '../../../../shell/title-strip-slot';
import { SettingsPage } from './settings-page';

describe('SettingsPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SettingsPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    await TestBed.inject(SettingsState).start();
    fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
  });

  it('saves the colour scheme the user picks', async (): Promise<void> => {
    const dark: HTMLInputElement | undefined = queryInputByTestId(fixture, 'segment-dark');
    dark?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ colorScheme: ColorScheme.Dark });
  });

  it('lets web pages stop following Orbit’s theme', async (): Promise<void> => {
    const toggle: HTMLInputElement | null | undefined = queryByTestId(fixture, 'pages-follow-theme')?.querySelector(
      'input',
    );
    expect(toggle?.checked).toBe(true);
    toggle?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ pagesFollowTheme: false });
  });

  it('keeps Orbit in the menu bar by default, and can stop', async (): Promise<void> => {
    const toggle: HTMLInputElement | null | undefined = queryByTestId(
      fixture,
      'keeps-running-in-menu-bar',
    )?.querySelector('input');
    expect(toggle?.checked).toBe(true);
    toggle?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ keepsRunningInMenuBar: false });
  });

  it('opens at login only once asked', async (): Promise<void> => {
    const toggle: HTMLInputElement | null | undefined = queryByTestId(fixture, 'opens-at-login')?.querySelector(
      'input',
    );
    expect(toggle?.checked).toBe(false);
    toggle?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ opensAtLogin: true });
  });

  it('shows the app version', (): void => {
    const about: HTMLElement | undefined = queryByTestId(fixture, 'about');
    expect(about?.textContent).toContain('0.0.0-preview');
  });

  it('opens the licences from About', async (): Promise<void> => {
    queryByTestId(fixture, 'show-licences')?.click();
    await fixture.whenStable();
    expect(bridge.licencesShown).toBe(1);
  });

  it('has a tab for each area, and opens one from the address', async (): Promise<void> => {
    const tabs: ReadonlyArray<string> = [...hostElement(fixture).querySelectorAll<HTMLElement>('[role="tab"]')].map(
      (tab: HTMLElement): string => tab.textContent.trim(),
    );
    expect(tabs).toEqual([
      'Appearance',
      'General',
      'Accounts',
      'Browser',
      'Shortcuts',
      'To-dos',
      'Downloads',
      'Backup',
      'Assistant',
      'About',
    ]);
    await TestBed.inject(Router).navigate([], { queryParams: { section: 'accounts' } });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'accounts-settings')?.closest('[role="tabpanel"]')?.hasAttribute('hidden')).toBe(
      false,
    );
  });

  it('saves a new home page from the Browser tab', async (): Promise<void> => {
    const field: HTMLInputElement | null | undefined = queryByTestId(fixture, 'home-page')?.querySelector('input');
    if (field === null || field === undefined) {
      throw new Error('No home page field.');
    }
    field.value = 'https://example.com/start';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    queryByTestId(fixture, 'save-home-page')?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ homePage: 'https://example.com/start' });
  });

  it('shows where downloads go and links to the assistant’s settings', (): void => {
    expect(queryByTestId(fixture, 'downloads-folder')?.textContent).not.toBe('…');
    expect(queryByTestId(fixture, 'assistant-connections')?.getAttribute('href')).toBe('/assistant/connections');
  });
});

describe('SettingsPage’s title strip', (): void => {
  let harness: RouterTestingHarness;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'mail', children: [] },
          { path: 'browser', children: [] },
          { path: 'settings', component: SettingsPage },
        ]),
        { provide: OrbitBridge, useValue: new PreviewOrbitBridge() },
      ],
    });
    await TestBed.inject(SettingsState).start();
    harness = await RouterTestingHarness.create();
  });

  // What the window's title strip would draw from the template Settings hands it.
  async function shown(): Promise<HTMLElement> {
    await harness.fixture.whenStable();
    const portal: Portal<unknown> | undefined = TestBed.inject(TitleStripSlot).portal();
    if (!(portal instanceof TemplatePortal)) {
      throw new Error('Settings put nothing in the title strip.');
    }
    const view: EmbeddedViewRef<unknown> = portal.viewContainerRef.createEmbeddedView(portal.templateRef);
    view.detectChanges();
    const strip: HTMLElement = document.createElement('header');
    strip.append(...view.rootNodes.filter((node: unknown): node is Node => node instanceof Node));
    return strip;
  }

  async function close(): Promise<void> {
    (await shown()).querySelector<HTMLElement>('[data-testid="settings-close"]')?.click();
    await harness.fixture.whenStable();
  }

  it('names Settings in the title strip while it shows, and gives the strip back after', async (): Promise<void> => {
    await harness.navigateByUrl('/settings', SettingsPage);
    expect((await shown()).querySelector('h1')?.textContent).toBe('Settings');
    await harness.navigateByUrl('/mail');
    expect(TestBed.inject(TitleStripSlot).portal()).toBeUndefined();
  });

  it('goes back to the page shown before, whichever area was chosen', async (): Promise<void> => {
    await harness.navigateByUrl('/mail');
    await harness.navigateByUrl('/settings', SettingsPage);
    await harness.navigateByUrl('/settings?section=accounts');
    await close();
    expect(TestBed.inject(Router).url).toBe('/mail');
  });

  it('goes to the browser when Settings was the first page', async (): Promise<void> => {
    await harness.navigateByUrl('/settings', SettingsPage);
    await close();
    expect(TestBed.inject(Router).url).toBe('/browser');
  });
});
