import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ColorScheme } from '@shared/models/color-scheme';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { SetupPage } from './setup-page';

describe('SetupPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SetupPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), { provide: OrbitBridge, useValue: bridge }],
    });
    await TestBed.inject(SettingsState).update({ isSetupDone: false });
    fixture = TestBed.createComponent(SetupPage);
    await fixture.whenStable();
  });

  async function press(testId: string): Promise<void> {
    queryByTestId(fixture, testId)?.click();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  async function isSetupDone(): Promise<boolean> {
    return (await bridge.settings.get()).isSetupDone;
  }

  it('goes through its steps and back, and is done only at the end', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'setup-progress')?.textContent).toBe('Step 1 of 4');
    expect(queryByTestId(fixture, 'setup-back')).toBeUndefined();
    await press('setup-next');
    await press('setup-back');
    expect(queryByTestId(fixture, 'setup-progress')?.textContent).toBe('Step 1 of 4');
    await press('setup-next');
    await press('setup-next');
    await press('setup-next');
    await expect(isSetupDone()).resolves.toBe(false);
    await press('setup-finish');
    await expect(isSetupDone()).resolves.toBe(true);
    expect(TestBed.inject(Router).url).toBe('/browser');
  });

  it('can be skipped from the first step, leaving everything as it was', async (): Promise<void> => {
    await press('setup-skip');
    await expect(isSetupDone()).resolves.toBe(true);
    expect(TestBed.inject(Router).url).toBe('/browser');
    expect((await bridge.browser.getPreferences()).importOffered).toBe(false);
    expect(bridge.browser.otherBrowserImports).toEqual([]);
  });

  it('changes how Orbit looks at once', async (): Promise<void> => {
    queryInputByTestId(fixture, 'segment-dark')?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ colorScheme: ColorScheme.Dark });
  });

  it('imports nothing unasked, and saves the new tab page asking the same again', async (): Promise<void> => {
    await press('setup-next');
    await press('setup-next');
    expect(bridge.browser.otherBrowserImports).toEqual([]);
    expect(bridge.browser.defaultBrowser.isDefault).toBe(false);
    expect((await bridge.browser.getPreferences()).importOffered).toBe(true);
  });

  it('offers only the accounts that can be connected straight away', async (): Promise<void> => {
    await press('setup-next');
    await press('setup-next');
    expect(queryByTestId(fixture, 'add-icloud')).toBeDefined();
    expect(queryByTestId(fixture, 'add-google')).toBeUndefined();
    expect(queryByTestId(fixture, 'add-microsoft')).toBeUndefined();
    expect(queryByTestId(fixture, 'add-pretend')).toBeUndefined();
    expect(queryByTestId(fixture, 'setup-google-note')).toBeDefined();
    expect(queryByTestId(fixture, 'setup-accounts')).toBeUndefined();
  });

  it('can go on to set up the assistant', async (): Promise<void> => {
    await press('setup-next');
    await press('setup-next');
    await press('setup-next');
    await press('setup-assistant');
    await expect(isSetupDone()).resolves.toBe(true);
    expect(TestBed.inject(Router).url).toBe('/assistant');
  });
});
