import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../core/platform/preview-orbit-bridge';
import { PrivateWindow } from '../core/platform/private-window';
import { SettingsState } from '../core/settings/settings-state';
import { setupGuard } from './setup-guard';

describe('setupGuard', (): void => {
  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'browser', canMatch: [setupGuard], children: [{ path: '**', children: [] }] },
          { path: '**', children: [] },
        ]),
        { provide: OrbitBridge, useValue: new PreviewOrbitBridge() },
      ],
    });
  });

  async function open(url: string, isSetupDone: boolean): Promise<string> {
    await TestBed.inject(SettingsState).update({ isSetupDone });
    await TestBed.inject(Router).navigateByUrl(url);
    return TestBed.inject(Router).url;
  }

  it('opens on the wizard until setup is done', async (): Promise<void> => {
    await expect(open('/browser', false)).resolves.toBe('/setup');
    await expect(open('/browser', true)).resolves.toBe('/browser');
  });

  it('leaves sign-in windows and other parts alone', async (): Promise<void> => {
    await expect(open('/browser/sign-in-window', false)).resolves.toBe('/browser/sign-in-window');
    await expect(open('/mail', false)).resolves.toBe('/mail');
  });

  it('leaves private windows alone', async (): Promise<void> => {
    TestBed.overrideProvider(PrivateWindow, { useValue: { isPrivate: true } });
    await expect(open('/browser', false)).resolves.toBe('/browser');
  });
});
