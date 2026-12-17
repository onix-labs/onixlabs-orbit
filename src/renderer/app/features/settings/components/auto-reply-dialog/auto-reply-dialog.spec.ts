import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AccountProvider } from '@shared/accounts/account-provider';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AutoReplyDialog } from './auto-reply-dialog';
import type { MailboxDialogData } from './mailbox-dialog-data';
import { MailboxDialogResult } from './mailbox-dialog-result';

const data: MailboxDialogData = {
  accountId: pretendAccount.id,
  email: pretendAccount.email,
  provider: AccountProvider.Pretend,
};

describe('AutoReplyDialog', (): void => {
  let fixture: ComponentFixture<AutoReplyDialog>;
  let bridge: PreviewOrbitBridge;
  const close: ReturnType<typeof vi.fn> = vi.fn();

  async function open(): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: { close } },
      ],
    });
    fixture = TestBed.createComponent(AutoReplyDialog);
    await fixture.whenStable();
  }

  function field(testId: string, selector: string): HTMLInputElement | HTMLTextAreaElement {
    const element: Element | null = hostElement(fixture).querySelector(`[data-testid="${testId}"] ${selector}`);
    if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLTextAreaElement)) {
      throw new Error(`No ${testId}.`);
    }
    return element;
  }

  async function type(testId: string, selector: string, value: string): Promise<void> {
    const element: HTMLInputElement | HTMLTextAreaElement = field(testId, selector);
    element.value = value;
    element.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function choose(state: AutoReplyState): Promise<void> {
    const radio: HTMLInputElement | null = hostElement(fixture).querySelector(`[data-testid="radio-${state}"]`);
    if (radio === null) {
      throw new Error(`No ${state} choice.`);
    }
    radio.checked = true;
    radio.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    hostElement(fixture)
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  beforeEach((): void => {
    close.mockReset();
    bridge = new PreviewOrbitBridge();
  });

  it('turns the reply on with its message, and closes saved', async (): Promise<void> => {
    await open();

    await choose(AutoReplyState.On);
    await type('auto-reply-message', 'textarea', 'Away until January.');
    await submit();

    const load: AutoReplyLoad = await bridge.mail.mailboxSettings.getAutoReply({ accountId: pretendAccount.id });
    expect(load.autoReply).toMatchObject({ state: AutoReplyState.On, message: 'Away until January.' });
    expect(close).toHaveBeenCalledWith(MailboxDialogResult.Saved);
  });

  it('asks for both times of a scheduled reply, and keeps the window open', async (): Promise<void> => {
    await open();

    await choose(AutoReplyState.Scheduled);
    await type('auto-reply-starts', 'input', '2026-12-24T09:00');
    await type('auto-reply-message', 'textarea', 'Away.');
    await submit();

    expect(close).not.toHaveBeenCalled();
    expect(hostElement(fixture).querySelector('[data-testid="auto-reply-failure"]')?.textContent).toContain(
      'when it ends',
    );
  });

  it('offers to reconnect an account without the permission', async (): Promise<void> => {
    bridge.mail.mailboxSettings.withoutPermission.add(pretendAccount.id);
    await open();

    expect(hostElement(fixture).querySelector('[data-testid="auto-reply-permission"]')?.textContent).toContain(
      'Reconnect',
    );
    expect(hostElement(fixture).querySelector('[data-testid="auto-reply-save"]')).toBeNull();
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="auto-reply-reconnect"]')?.click();

    expect(close).toHaveBeenCalledWith(MailboxDialogResult.Reconnect);
  });
});
