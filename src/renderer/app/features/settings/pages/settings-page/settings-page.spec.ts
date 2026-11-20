import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ColorScheme } from '@shared/models/color-scheme';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { SettingsPage } from './settings-page';

describe('SettingsPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SettingsPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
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

  it('shows the app version', (): void => {
    const about: HTMLElement | undefined = queryByTestId(fixture, 'about');
    expect(about?.textContent).toContain('0.0.0-preview');
  });
});
