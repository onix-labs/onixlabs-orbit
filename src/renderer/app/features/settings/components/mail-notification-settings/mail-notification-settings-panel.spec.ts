import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { hostElement } from '../../../../../../testing/host-element';
import { MailNotificationSettingsPanel } from './mail-notification-settings-panel';

describe('MailNotificationSettingsPanel', (): void => {
  let fixture: ComponentFixture<MailNotificationSettingsPanel>;
  let bridge: PreviewOrbitBridge;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(MailNotificationSettingsPanel);
    fixture.componentRef.setInput('accounts', [{ ...pretendAccount, needsSignIn: false }]);
    await fixture.whenStable();
  });

  function toggle(testId: string): void {
    hostElement(fixture).querySelector<HTMLInputElement>(`[data-testid="${testId}"] input`)?.click();
  }

  it('keeps each switch, and turns one account off on its own', async (): Promise<void> => {
    toggle('notify-preview');
    toggle('notify-account-pretend');
    await fixture.whenStable();

    const saved: Awaited<ReturnType<PreviewOrbitBridge['mail']['getNotificationSettings']>> =
      await bridge.mail.getNotificationSettings();
    expect(saved.isPreviewShown).toBe(false);
    expect(saved.mutedAccountIds).toEqual([pretendAccount.id]);
    expect(saved.isEnabled).toBe(true);
  });
});
