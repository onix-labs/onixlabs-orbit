import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AccountProvider } from '@shared/accounts/account-provider';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { isMailRuleId } from '@shared/mail/mailbox-settings/is-mail-rule-id';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleId } from '@shared/mail/mailbox-settings/mail-rule-id';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { MailboxDialogData } from '../auto-reply-dialog/mailbox-dialog-data';
import { MailboxDialogResult } from '../auto-reply-dialog/mailbox-dialog-result';
import { MailRulesDialog } from './mail-rules-dialog';

const data: MailboxDialogData = {
  accountId: pretendAccount.id,
  email: pretendAccount.email,
  provider: AccountProvider.Pretend,
};

function ruleId(value: string): MailRuleId {
  if (!isMailRuleId(value)) {
    throw new Error(value);
  }
  return value;
}

const readOnly: MailRule = {
  id: ruleId('rule-query'),
  name: 'Big mail',
  isEnabled: true,
  conditions: { hasAttachment: false },
  actions: { markRead: false, flag: false, delete: true, stopProcessing: false },
  isEditable: false,
  summary: 'Also uses size.',
};

describe('MailRulesDialog', (): void => {
  let fixture: ComponentFixture<MailRulesDialog>;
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
    fixture = TestBed.createComponent(MailRulesDialog);
    await fixture.whenStable();
  }

  function byTestId(testId: string): HTMLElement | null {
    return hostElement(fixture).querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  }

  async function click(testId: string): Promise<void> {
    byTestId(testId)?.click();
    await fixture.whenStable();
  }

  async function type(testId: string, value: string): Promise<void> {
    const input: HTMLInputElement | null = hostElement(fixture).querySelector(`[data-testid="${testId}"] input`);
    if (input === null) {
      throw new Error(`No ${testId}.`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function tick(testId: string): Promise<void> {
    const input: HTMLInputElement | null = hostElement(fixture).querySelector(`[data-testid="${testId}"] input`);
    if (input === null) {
      throw new Error(`No ${testId}.`);
    }
    input.checked = true;
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function rules(): Promise<MailRulesLoad> {
    return bridge.mail.mailboxSettings.listRules({ accountId: pretendAccount.id });
  }

  beforeEach((): void => {
    close.mockReset();
    bridge = new PreviewOrbitBridge();
  });

  it('adds a rule that marks a sender’s mail read, and lists it', async (): Promise<void> => {
    await open();

    await click('rule-add');
    await type('rule-name', 'Shop');
    await type('rule-from', 'shop@example.com');
    await tick('rule-read');
    byTestId('rule-editor')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect((await rules()).rules).toMatchObject([
      { name: 'Shop', conditions: { from: 'shop@example.com' }, actions: { markRead: true } },
    ]);
    await vi.waitFor(async (): Promise<void> => {
      await fixture.whenStable();
      expect(byTestId('rules-list')?.textContent).toContain('From shop@example.com → mark read');
    });
  });

  it('says what a rule is missing rather than saving it', async (): Promise<void> => {
    await open();

    await click('rule-add');
    await type('rule-name', 'Nothing');
    await tick('rule-delete');
    byTestId('rule-editor')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(byTestId('rules-failure')?.textContent).toContain('what the rule matches');
    expect((await rules()).rules).toEqual([]);
  });

  it('shows a rule Orbit can’t edit read-only, and deletes it once asked twice', async (): Promise<void> => {
    bridge.mail.mailboxSettings.seedRules(pretendAccount.id, [readOnly]);
    await open();

    expect(byTestId('rule-read-only')?.textContent).toContain('Also uses size. Edit it in The pretend inbox.');
    expect(byTestId('rule-edit')).toBeNull();
    await click('rule-remove');
    expect((await rules()).rules).toHaveLength(1);
    await click('rule-delete-confirm');

    expect((await rules()).rules).toEqual([]);
  });

  it('offers to reconnect an account that can’t read its rules', async (): Promise<void> => {
    bridge.mail.mailboxSettings.withoutPermission.add(pretendAccount.id);
    await open();

    expect(byTestId('rules-permission')).not.toBeNull();
    expect(byTestId('rule-add')).toBeNull();
    await click('rules-reconnect');

    expect(close).toHaveBeenCalledWith(MailboxDialogResult.Reconnect);
  });
});
