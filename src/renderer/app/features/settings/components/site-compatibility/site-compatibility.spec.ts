import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRuleEntry } from '@shared/browser/user-agent-rule-entry';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SiteCompatibility } from './site-compatibility';

function selectIn(element: HTMLElement | undefined): HTMLSelectElement {
  const select: HTMLSelectElement | null | undefined = element?.querySelector('select');
  if (select === null || select === undefined) {
    throw new Error('No select.');
  }
  return select;
}

describe('SiteCompatibility', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SiteCompatibility>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(SiteCompatibility);
    await flushAsync();
    await fixture.whenStable();
  });

  async function rules(): Promise<ReadonlyArray<UserAgentRuleEntry>> {
    return bridge.browser.listUserAgentRules();
  }

  it('shows Orbit’s built-in rule, and lets the user change it and change it back', async (): Promise<void> => {
    const whatsApp: HTMLElement | undefined = queryByTestId(fixture, 'user-agent-rule-web.whatsapp.com');
    expect(whatsApp?.textContent).toContain('Built in');
    expect(queryByTestId(fixture, 'remove-user-agent-rule-web.whatsapp.com')).toBeUndefined();
    const select: HTMLSelectElement = selectIn(whatsApp);
    select.value = UserAgentPreset.Safari;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect((await rules())[0]).toMatchObject({ preset: UserAgentPreset.Safari, isUserRule: true });

    queryByTestId(fixture, 'remove-user-agent-rule-web.whatsapp.com')?.click();
    await fixture.whenStable();
    expect((await rules())[0]).toMatchObject({ preset: UserAgentPreset.Chromium, isUserRule: false });
  });

  it('adds a site with a wildcard, and removes it', async (): Promise<void> => {
    const host: HTMLInputElement | null | undefined = queryByTestId(fixture, 'user-agent-rule-host')?.querySelector(
      'input',
    );
    if (host === null || host === undefined) {
      throw new Error('No host field.');
    }
    host.value = ' *.Legacy.example ';
    host.dispatchEvent(new Event('input'));
    const preset: HTMLSelectElement = selectIn(queryByTestId(fixture, 'user-agent-rule-preset'));
    preset.value = UserAgentPreset.Chrome;
    preset.dispatchEvent(new Event('change'));
    queryByTestId(fixture, 'add-user-agent-rule')?.click();
    await fixture.whenStable();
    expect((await rules())[1]).toMatchObject({ host: '*.legacy.example', preset: UserAgentPreset.Chrome });
    expect(queryByTestId(fixture, 'user-agent-rule-*.legacy.example')).toBeDefined();

    queryByTestId(fixture, 'remove-user-agent-rule-*.legacy.example')?.click();
    await fixture.whenStable();
    expect(await rules()).toHaveLength(1);
  });

  it('refuses something that is not a host', async (): Promise<void> => {
    const host: HTMLInputElement | null | undefined = queryByTestId(fixture, 'user-agent-rule-host')?.querySelector(
      'input',
    );
    if (host === null || host === undefined) {
      throw new Error('No host field.');
    }
    host.value = 'https://example.com/page';
    host.dispatchEvent(new Event('input'));
    queryByTestId(fixture, 'add-user-agent-rule')?.click();
    await fixture.whenStable();
    expect(await rules()).toHaveLength(1);
    expect(queryByTestId(fixture, 'user-agent-rule-host')?.textContent).toContain('Enter a host');
  });
});
