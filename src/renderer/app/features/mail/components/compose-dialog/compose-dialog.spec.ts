import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { ConfirmOptions } from '@pebble/services/confirm-options';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { MailSendFailure } from '@shared/mail/mail-send-failure';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ComposeAction } from '../../services/compose-action';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import type { ComposeOutbox } from '../../services/compose-outbox';
import { ComposeDialog } from './compose-dialog';

class ClosingRef {
  public result: ComposeAction | undefined = undefined;
  public closed: boolean = false;

  public close(result?: ComposeAction): void {
    this.closed = true;
    this.result = result;
  }
}

class ScriptedOutbox implements ComposeOutbox {
  public readonly sent: Array<OutgoingMail> = [];
  public readonly drafts: Array<OutgoingMail> = [];
  public answers: Array<MailSendResult> = [];
  public pending: Promise<void> = Promise.resolve();

  public async send(mail: OutgoingMail): Promise<MailSendResult> {
    await this.pending;
    const answer: MailSendResult = this.answers.shift() ?? { isSent: true };
    if (answer.isSent) {
      this.sent.push(mail);
    }
    return answer;
  }

  public async saveDraft(mail: OutgoingMail): Promise<boolean> {
    this.drafts.push(mail);
    return Promise.resolve(true);
  }
}

class AnsweringConfirm {
  public readonly asked: Array<ConfirmOptions> = [];
  public answer: boolean = false;

  public async ask(options: ConfirmOptions): Promise<boolean> {
    this.asked.push(options);
    return Promise.resolve(this.answer);
  }
}

const newDraft: ComposeDraft = {
  mode: ComposeMode.New,
  accountId: pretendAccount.id,
  original: undefined,
  to: '',
  cc: '',
  bcc: '',
  subject: '',
  body: '',
};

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

function valueOf(fixture: ComponentFixture<ComposeDialog>, label: string): string {
  const field: HTMLInputElement | HTMLTextAreaElement | undefined = Array.from(
    hostElement(fixture).querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea'),
  ).find(
    (candidate: HTMLInputElement | HTMLTextAreaElement): boolean => candidate.labels?.[0]?.textContent.trim() === label,
  );
  return field?.value ?? '';
}

describe('ComposeDialog', (): void => {
  let fixture: ComponentFixture<ComposeDialog>;
  let ref: ClosingRef;
  let outbox: ScriptedOutbox;
  let confirm: AnsweringConfirm;

  beforeEach(async (): Promise<void> => {
    ref = new ClosingRef();
    outbox = new ScriptedOutbox();
    confirm = new AnsweringConfirm();
    const data: ComposeDialogData = {
      draft: newDraft,
      accounts: [{ ...pretendAccount, needsSignIn: false }],
      outbox,
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: ref },
        { provide: PebbleConfirm, useValue: confirm },
      ],
    });
    fixture = TestBed.createComponent(ComposeDialog);
    await fixture.whenStable();
  });

  function writeToAda(): void {
    type(fixture, 'To', 'Ada Lovelace <ada@example.com>');
    type(fixture, 'Subject', 'Hello');
    type(fixture, 'Message', 'Hi **Ada**');
  }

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

  it('sends the message, then closes', async (): Promise<void> => {
    writeToAda();

    queryByTestId(fixture, 'compose-send')?.click();
    await fixture.whenStable();

    expect(outbox.sent).toEqual([
      {
        accountId: pretendAccount.id,
        mode: ComposeMode.New,
        original: undefined,
        to: [{ name: 'Ada Lovelace', address: 'ada@example.com' }],
        cc: [],
        bcc: [],
        subject: 'Hello',
        body: 'Hi **Ada**',
      },
    ]);
    expect(ref.result).toBe(ComposeAction.Send);
  });

  it('stays open saying “Sending…” until the message has gone', async (): Promise<void> => {
    let release: () => void = (): void => undefined;
    outbox.pending = new Promise<void>((resolve: () => void): void => {
      release = resolve;
    });
    writeToAda();

    queryByTestId(fixture, 'compose-send')?.click();
    fixture.detectChanges();

    expect(ref.closed).toBe(false);
    expect(queryByTestId(fixture, 'compose-send')?.textContent.trim()).toBe('Sending…');
    expect(queryByTestId(fixture, 'compose-send')?.hasAttribute('disabled')).toBe(true);
    release();
    await vi.waitFor((): void => {
      expect(ref.result).toBe(ComposeAction.Send);
    });
  });

  it('keeps everything when a send fails, says why, and tries again', async (): Promise<void> => {
    outbox.answers = [{ isSent: false, failure: MailSendFailure.Offline }];
    writeToAda();

    queryByTestId(fixture, 'compose-send')?.click();
    await fixture.whenStable();

    expect(ref.closed).toBe(false);
    expect(queryByTestId(fixture, 'compose-failure')?.textContent).toContain('Check your internet connection');
    expect(valueOf(fixture, 'To')).toBe('Ada Lovelace <ada@example.com>');
    expect(valueOf(fixture, 'Message')).toBe('Hi **Ada**');
    queryByTestId(fixture, 'compose-retry')?.click();
    await fixture.whenStable();
    expect(outbox.sent).toHaveLength(1);
    expect(ref.result).toBe(ComposeAction.Send);
  });

  it('saves a failed message as a draft instead', async (): Promise<void> => {
    outbox.answers = [{ isSent: false, failure: MailSendFailure.SignInRequired }];
    writeToAda();
    queryByTestId(fixture, 'compose-send')?.click();
    await fixture.whenStable();

    queryByTestId(fixture, 'compose-failure-save-draft')?.click();
    await fixture.whenStable();

    expect(outbox.drafts.map((mail: OutgoingMail): string => mail.subject)).toEqual(['Hello']);
    expect(ref.result).toBe(ComposeAction.SaveDraft);
  });

  it('saves a draft without recipients', async (): Promise<void> => {
    type(fixture, 'Subject', 'Later');

    queryByTestId(fixture, 'compose-save-draft')?.click();
    await fixture.whenStable();

    expect(ref.result).toBe(ComposeAction.SaveDraft);
  });

  it('discards an untouched message without asking', async (): Promise<void> => {
    queryByTestId(fixture, 'compose-discard')?.click();
    await fixture.whenStable();

    expect(confirm.asked).toHaveLength(0);
    expect(ref.closed).toBe(true);
  });

  it('asks before discarding what was written, and keeps it when the user says no', async (): Promise<void> => {
    type(fixture, 'Message', 'Half a thought');

    queryByTestId(fixture, 'compose-discard')?.click();
    await fixture.whenStable();

    expect(confirm.asked.map((options: ConfirmOptions): string => options.heading)).toEqual(['Discard this message?']);
    expect(ref.closed).toBe(false);
    confirm.answer = true;
    queryByTestId(fixture, 'compose-discard')?.click();
    await fixture.whenStable();
    expect(ref.closed).toBe(true);
  });
});

describe('ComposeDialog forwarding', (): void => {
  it('says the forwarded message goes below what the user writes', async (): Promise<void> => {
    const data: ComposeDialogData = {
      draft: {
        ...newDraft,
        mode: ComposeMode.Forward,
        original: mailMessageIdSchema.parse('message-1'),
        subject: 'Fwd: Plans',
      },
      accounts: [{ ...pretendAccount, needsSignIn: false }],
      outbox: new ScriptedOutbox(),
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
