import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ComposeAction } from '../../services/compose-action';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeResult } from '../../services/compose-result';
import { ComposeDialog } from './compose-dialog';

class ClosingRef {
  public result: ComposeResult | undefined = undefined;
  public closed: boolean = false;

  public close(result?: ComposeResult): void {
    this.closed = true;
    this.result = result;
  }
}

function type(fixture: ComponentFixture<ComposeDialog>, label: string, value: string): void {
  const field: HTMLInputElement | HTMLTextAreaElement | null =
    Array.from(hostElement(fixture).querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')).find(
      (candidate: HTMLInputElement | HTMLTextAreaElement): boolean =>
        candidate.labels?.[0]?.textContent.trim() === label,
    ) ?? null;
  if (field === null) {
    throw new Error(`No ${label} field.`);
  }
  field.value = value;
  field.dispatchEvent(new Event('input'));
}

describe('ComposeDialog', (): void => {
  let fixture: ComponentFixture<ComposeDialog>;
  let ref: ClosingRef;

  beforeEach(async (): Promise<void> => {
    ref = new ClosingRef();
    const data: ComposeDialogData = {
      draft: {
        mode: ComposeMode.New,
        accountId: pretendAccount.id,
        original: undefined,
        to: '',
        cc: '',
        subject: '',
        body: '',
      },
      accounts: [{ ...pretendAccount, needsSignIn: false }],
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: ref },
      ],
    });
    fixture = TestBed.createComponent(ComposeDialog);
    await fixture.whenStable();
  });

  it('will not send without a recipient', async (): Promise<void> => {
    queryByTestId(fixture, 'compose-send')?.click();
    await fixture.whenStable();
    expect(ref.closed).toBe(false);
    expect(hostElement(fixture).textContent).toContain('Add at least one recipient.');
  });

  it('refuses an address that is not one', async (): Promise<void> => {
    type(fixture, 'To', 'ada@example.com, not-an-address');
    queryByTestId(fixture, 'compose-send')?.click();
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('“not-an-address” is not an email address.');
  });

  it('closes with the message when the user presses Send', (): void => {
    type(fixture, 'To', 'Ada Lovelace <ada@example.com>');
    type(fixture, 'Subject', 'Hello');
    type(fixture, 'Message', 'Hi **Ada**');
    queryByTestId(fixture, 'compose-send')?.click();
    expect(ref.result).toEqual({
      action: ComposeAction.Send,
      mail: {
        accountId: pretendAccount.id,
        mode: ComposeMode.New,
        original: undefined,
        to: [{ name: 'Ada Lovelace', address: 'ada@example.com' }],
        cc: [],
        bcc: [],
        subject: 'Hello',
        body: 'Hi **Ada**',
      },
    });
  });

  it('saves a draft without recipients', (): void => {
    type(fixture, 'Subject', 'Later');
    queryByTestId(fixture, 'compose-save-draft')?.click();
    expect(ref.result?.action).toBe(ComposeAction.SaveDraft);
  });
});

describe('ComposeDialog forwarding', (): void => {
  it('says the forwarded message goes below what the user writes', async (): Promise<void> => {
    const data: ComposeDialogData = {
      draft: {
        mode: ComposeMode.Forward,
        accountId: pretendAccount.id,
        original: mailMessageIdSchema.parse('message-1'),
        to: '',
        cc: '',
        subject: 'Fwd: Plans',
        body: '',
      },
      accounts: [{ ...pretendAccount, needsSignIn: false }],
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: new ClosingRef() },
      ],
    });
    const fixture: ComponentFixture<ComposeDialog> = TestBed.createComponent(ComposeDialog);
    await fixture.whenStable();
    expect(hostElement(fixture).textContent).toContain('The forwarded message goes below what you write.');
  });
});
