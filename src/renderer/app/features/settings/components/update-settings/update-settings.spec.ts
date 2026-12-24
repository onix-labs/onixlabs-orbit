import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { UpdateStage } from '@shared/updates/update-stage';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { UpdateSettings } from './update-settings';

describe('UpdateSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<UpdateSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    await TestBed.inject(SettingsState).start();
    fixture = TestBed.createComponent(UpdateSettings);
    await fixture.whenStable();
  });

  function said(): string {
    return queryByTestId(fixture, 'update-status')?.textContent ?? '';
  }

  it('shows this version, and looks for a newer one when asked', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'current-version')?.textContent).toContain('0.0.0-preview');
    queryByTestId(fixture, 'check-for-updates')?.click();
    await fixture.whenStable();
    expect(said()).toContain('This is the newest version');
  });

  it('follows a download, then offers to restart, and restarts only when asked', async (): Promise<void> => {
    bridge.updates.change({ stage: UpdateStage.Downloading, version: '0.2.0' });
    await fixture.whenStable();
    expect(said()).toContain('Downloading Orbit 0.2.0');
    expect(queryByTestId(fixture, 'check-for-updates')?.hasAttribute('disabled')).toBe(true);

    bridge.updates.change({ stage: UpdateStage.Ready, version: '0.2.0' });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'check-for-updates')).toBeUndefined();
    expect(bridge.updates.restarts).toBe(0);
    queryByTestId(fixture, 'restart-to-update')?.click();
    await fixture.whenStable();
    expect(bridge.updates.restarts).toBe(1);
  });

  it('says why an update failed, and can try again', async (): Promise<void> => {
    bridge.updates.change({ stage: UpdateStage.Failed, version: '0.2.0', problem: 'It couldn’t be downloaded.' });
    await fixture.whenStable();
    expect(said()).toContain('couldn’t be downloaded');
    queryByTestId(fixture, 'check-for-updates')?.click();
    await fixture.whenStable();
    expect(bridge.updates.checks).toBe(1);
  });

  it('leaves the download to the user when their Mac will want a password', async (): Promise<void> => {
    bridge.updates.change({ stage: UpdateStage.Available, version: '0.2.0' });
    await fixture.whenStable();
    expect(said()).toContain('administrator’s password');
    expect(queryByTestId(fixture, 'check-for-updates')?.textContent).toContain('Download Update');
    expect(bridge.updates.checks).toBe(0);
  });

  it('can be told not to update by itself', async (): Promise<void> => {
    const toggle: HTMLInputElement | null | undefined = queryByTestId(fixture, 'updates-automatically')?.querySelector(
      'input',
    );
    expect(toggle?.checked).toBe(true);
    toggle?.click();
    await fixture.whenStable();
    await expect(bridge.settings.get()).resolves.toMatchObject({ updatesAutomatically: false });
  });

  it('looks each time the menu item brings the user here', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    for (const expected of [1, 2]) {
      await router.navigate([], { queryParams: { section: 'general', updates: 'check' } });
      await fixture.whenStable();
      expect(bridge.updates.checks).toBe(expected);
      expect(router.url).toBe('/?section=general');
    }
  });
});
