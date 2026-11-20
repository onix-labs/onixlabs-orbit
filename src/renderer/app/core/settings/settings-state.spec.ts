import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ColorScheme } from '@shared/models/color-scheme';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../platform/orbit-bridge';
import { PreviewOrbitBridge } from '../platform/preview-orbit-bridge';
import { SettingsState } from './settings-state';

describe('SettingsState', (): void => {
  let bridge: PreviewOrbitBridge;
  let state: SettingsState;
  let document: Document;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    state = TestBed.inject(SettingsState);
    document = TestBed.inject(DOCUMENT);
    await state.start();
  });

  it('applies the colour scheme to the page', async (): Promise<void> => {
    await state.update({ colorScheme: ColorScheme.Dark });
    expect(document.documentElement.dataset['colorScheme']).toBe(ColorScheme.Dark);
  });

  it('follows a change made in another window', async (): Promise<void> => {
    await bridge.settings.update({ colorScheme: ColorScheme.Light });
    expect(state.colorScheme()).toBe(ColorScheme.Light);
  });
});
