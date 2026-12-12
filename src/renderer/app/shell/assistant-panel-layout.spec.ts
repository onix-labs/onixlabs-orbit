import { TestBed } from '@angular/core/testing';
import { AssistantPanelWidths } from '@shared/models/assistant-panel-widths';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../core/platform/preview-orbit-bridge';
import { SettingsState } from '../core/settings/settings-state';
import { AssistantPanelLayout } from './assistant-panel-layout';

describe('AssistantPanelLayout', (): void => {
  let bridge: PreviewOrbitBridge;
  let layout: AssistantPanelLayout;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    await TestBed.inject(SettingsState).start();
    layout = TestBed.inject(AssistantPanelLayout);
  });

  it('starts closed, at the default width', (): void => {
    expect(layout.isShown()).toBe(false);
    expect(layout.width()).toBe(AssistantPanelWidths.Default);
  });

  it('keeps the panel open or closed in the settings', async (): Promise<void> => {
    await layout.open();
    await expect(bridge.settings.get()).resolves.toMatchObject({ isAssistantPanelShown: true });
    await layout.toggle();
    expect(layout.isShown()).toBe(false);
    await layout.toggle();
    await layout.close();
    await expect(bridge.settings.get()).resolves.toMatchObject({ isAssistantPanelShown: false });
  });

  it('keeps the width the panel was dragged to', async (): Promise<void> => {
    await layout.resize(480);
    expect(layout.width()).toBe(480);
    await expect(bridge.settings.get()).resolves.toMatchObject({ assistantPanelWidth: 480 });
  });
});
