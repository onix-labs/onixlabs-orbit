import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ProfileSettings } from './profile-settings';

describe('ProfileSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<ProfileSettings>;

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  async function press(testId: string, within?: string): Promise<void> {
    const scope: HTMLElement | null | undefined = within === undefined ? null : queryByTestId(fixture, within);
    const target: HTMLElement | null | undefined =
      within === undefined
        ? queryByTestId(fixture, testId)
        : (scope?.querySelector<HTMLElement>(`[data-testid="${testId}"]`) ?? null);
    if (target === null || target === undefined) {
      throw new Error(`No ${testId}.`);
    }
    target.click();
    await settle();
  }

  function name(value: string): void {
    const input: HTMLInputElement | null | undefined = queryByTestId(fixture, 'profile-name')?.querySelector('input');
    if (input === null || input === undefined) {
      throw new Error('No name.');
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function names(): ReadonlyArray<string> {
    return bridge.browser.profiles.map((profile: BrowserProfile): string => profile.name);
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(ProfileSettings);
    await settle();
  });

  it('makes a profile in a colour of its own, renames it, and opens a window in it', async (): Promise<void> => {
    await press('profile-new');
    name('Work');
    await press('profile-save');
    expect(names()).toEqual(['Personal', 'Work']);
    expect(bridge.browser.profiles[1]?.color).not.toBe(ProfileColor.Blue);
    await press('profile-edit', 'profile-Work');
    name('Office');
    await press('profile-color-teal');
    await press('profile-save');
    expect(bridge.browser.profiles[1]).toMatchObject({ name: 'Office', color: ProfileColor.Teal });
    await press('profile-open', 'profile-Office');
    expect(bridge.browser.openedProfiles).toEqual([bridge.browser.profiles[1]?.id]);
  });

  it('asks before deleting, and offers no delete for the first profile', async (): Promise<void> => {
    await bridge.browser.createProfile({ name: 'Work', color: ProfileColor.Coral });
    await settle();
    expect(queryByTestId(fixture, 'profile-Personal')?.querySelector('[data-testid="profile-remove"]')).toBeNull();
    await press('profile-remove', 'profile-Work');
    expect(queryByTestId(fixture, 'profile-ask-remove')?.textContent).toContain('saved passwords');
    await press('profile-keep');
    expect(names()).toEqual(['Personal', 'Work']);
    await press('profile-remove', 'profile-Work');
    await press('profile-confirm-remove');
    expect(names()).toEqual(['Personal']);
  });

  it('says why a change was refused, and keeps what was typed', async (): Promise<void> => {
    await press('profile-new');
    await press('profile-save');
    expect(queryByTestId(fixture, 'profile-error')?.textContent).toContain('name');
    bridge.browser.profileProblem = 'There is already a profile called “Personal”.';
    name('Personal');
    await press('profile-save');
    expect(queryByTestId(fixture, 'profile-error')?.textContent).toContain('already');
    expect(queryByTestId(fixture, 'profile-form')).not.toBeNull();
  });
});
