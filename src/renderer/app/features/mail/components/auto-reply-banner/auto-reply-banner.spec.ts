import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AutoReplyBanner } from './auto-reply-banner';

describe('AutoReplyBanner', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<AutoReplyBanner>;

  async function open(): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(AutoReplyBanner);
    await fixture.whenStable();
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
  });

  it('shows nothing while no reply is on', async (): Promise<void> => {
    await open();

    expect(hostElement(fixture).textContent.trim()).toBe('');
  });

  it('says out of office is on, and turns it off', async (): Promise<void> => {
    await bridge.mail.mailboxSettings.saveAutoReply({
      accountId: pretendAccount.id,
      autoReply: { state: AutoReplyState.On, message: 'Away', audience: AutoReplyAudience.Everyone },
    });
    await open();

    expect(queryByTestId(fixture, `auto-reply-banner-${pretendAccount.id}`)?.textContent).toContain(
      'Out of office is on',
    );
    queryByTestId(fixture, 'auto-reply-turn-off')?.click();

    await vi.waitFor(async (): Promise<void> => {
      await fixture.whenStable();
      expect(queryByTestId(fixture, `auto-reply-banner-${pretendAccount.id}`)).toBeUndefined();
    });
    expect((await bridge.mail.mailboxSettings.getAutoReply({ accountId: pretendAccount.id })).autoReply?.state).toBe(
      AutoReplyState.Off,
    );
  });
});
