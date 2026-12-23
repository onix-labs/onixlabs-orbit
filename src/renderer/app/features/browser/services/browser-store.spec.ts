import { TestBed } from '@angular/core/testing';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import { ShellCommand } from '@shared/browser/shell-command';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { BrowserStore } from './browser-store';

describe('BrowserStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: BrowserStore;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, BrowserStore] });
    store = TestBed.inject(BrowserStore);
    await store.start();
  });

  it('mirrors the window’s tabs', (): void => {
    expect(store.tabs()).toHaveLength(1);
    expect(store.activeTab()?.url).toBe('https://duckduckgo.com/');
  });

  it('navigates the active tab', async (): Promise<void> => {
    await store.navigate('orbit browser');
    expect(store.activeTab()?.url).toBe('https://duckduckgo.com/?q=orbit%20browser');
  });

  it('opens the new tab page', async (): Promise<void> => {
    await store.newTab();
    expect(store.activeTab()?.url).toBe('orbit://new-tab');
  });

  it('passes on the application menu’s commands, even the same one twice', (): void => {
    const seen: Array<ShellCommand | undefined> = [];
    bridge.browser.sendShellCommand({ command: ShellCommand.Find });
    seen.push(store.command()?.command);
    bridge.browser.sendShellCommand({ command: ShellCommand.Find });
    seen.push(store.command()?.command);
    expect(seen).toEqual([ShellCommand.Find, ShellCommand.Find]);
  });

  it('passes on the suggestion chosen in the pop-up', (): void => {
    bridge.browser.chooseSuggestion({ kind: SuggestionKind.Search, title: 'x', url: 'https://duckduckgo.com/?q=x' });
    expect(store.chosenSuggestion()?.url).toBe('https://duckduckgo.com/?q=x');
  });

  it('names the window’s profile only once there is another', async (): Promise<void> => {
    expect(store.profile()).toBeUndefined();
    await bridge.browser.createProfile({ name: 'Work', color: ProfileColor.Coral });
    expect(store.profile()?.name).toBe('Personal');
  });
});
