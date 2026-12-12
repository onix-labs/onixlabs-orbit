import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SpellingSettings } from './spelling-settings';

describe('SpellingSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SpellingSettings>;

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  async function start(): Promise<void> {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(SpellingSettings);
    await settle();
  }

  function input(testId: string): HTMLInputElement {
    const element: HTMLInputElement | null | undefined = queryByTestId(fixture, testId)?.querySelector('input');
    if (element === null || element === undefined) {
      throw new Error(`No input in ${testId}.`);
    }
    return element;
  }

  async function click(testId: string): Promise<void> {
    input(testId).click();
    await settle();
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
  });

  it('uses the system’s languages to begin with, and names them', async (): Promise<void> => {
    await start();

    expect(input('spelling-use-system').checked).toBe(true);
    expect(queryByTestId(fixture, 'spelling-use-system')?.textContent).toContain('British English');
    expect(queryByTestId(fixture, 'spelling-languages')).toBeUndefined();
  });

  it('lists the languages Orbit has once the system’s are turned off, and keeps those ticked', async (): Promise<void> => {
    await start();

    await click('spelling-use-system');
    expect(bridge.browser.preferences.spellCheckLanguages).toEqual(['en-GB']);
    expect(input('spelling-language-en-GB').checked).toBe(true);

    await click('spelling-language-fr');
    expect(bridge.browser.preferences.spellCheckLanguages).toEqual(['en-GB', 'fr']);

    await click('spelling-language-en-GB');
    await click('spelling-language-fr');
    expect(bridge.browser.preferences.spellCheckLanguages).toEqual([]);
    expect(input('spelling-use-system').checked).toBe(true);
  });

  it('shows the list when the system’s languages match none Orbit has', async (): Promise<void> => {
    bridge.browser.spellCheckOptions = { ...bridge.browser.spellCheckOptions, system: [] };
    await start();

    await click('spelling-use-system');
    expect(input('spelling-use-system').checked).toBe(false);
    await click('spelling-language-fr');

    expect(bridge.browser.preferences.spellCheckLanguages).toEqual(['fr']);
  });

  it('says where to choose them when the system’s own checker picks them', async (): Promise<void> => {
    bridge.browser.spellCheckOptions = { ...bridge.browser.spellCheckOptions, usesSystemChecker: true };

    await start();

    expect(queryByTestId(fixture, 'spelling-system-checker')?.textContent).toContain('System Settings');
    expect(queryByTestId(fixture, 'spelling-use-system')).toBeUndefined();
  });
});
