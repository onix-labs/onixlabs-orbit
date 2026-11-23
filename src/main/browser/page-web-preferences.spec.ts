import type { WebPreferences } from 'electron';
import { describe, expect, it } from 'vitest';

import { pageWebPreferences } from './page-web-preferences';

describe('pageWebPreferences', (): void => {
  it('switches on the PDF viewer and loosens nothing else', (): void => {
    const preferences: WebPreferences = pageWebPreferences(undefined);
    expect(preferences).toMatchObject({
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      nodeIntegrationInWorker: false,
      webviewTag: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      plugins: true,
    });
    expect(preferences.preload).toBeUndefined();
  });

  it('gives a docked app its preload, and nothing more', (): void => {
    const preferences: WebPreferences = pageWebPreferences('/app/dock-page-preload.js');
    expect(preferences.preload).toBe('/app/dock-page-preload.js');
    expect(preferences.sandbox).toBe(true);
    expect(preferences.contextIsolation).toBe(true);
  });
});
