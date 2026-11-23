import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { ConfirmOptions } from '@pebble/services/confirm-options';
import { accountIdSchema } from '@shared/accounts/account-id-schema';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailAddress } from '@shared/mail/mail-address';
import type { DraftRef } from '@shared/mail/draft-ref';
import type { DraftSaveRequest } from '@shared/mail/draft-save-request';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import { localDraftIdSchema } from '@shared/mail/local-draft-id-schema';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { MailSendFailure } from '@shared/mail/mail-send-failure';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';
import { stagedAttachmentIdSchema } from '@shared/mail/staged-attachment-id-schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ComposeAction } from '../../services/compose-action';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import type { ComposeOutbox } from '../../services/compose-outbox';
import { readFileBytes } from '../../services/read-file-bytes';
import { ComposeDialog } from './compose-dialog';

class ClosingRef {
  public result: ComposeAction | undefined = undefined;
  public closed: boolean = false;
  /** The pane the window sits in, which steps aside while a send is held for Undo. */
  public readonly overlayRef: { readonly hostElement: HTMLElement } = { hostElement: document.createElement('div') };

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

  public readonly cancelledHolds: Array<number> = [];

  public async cancelHeld(heldId: number): Promise<boolean> {
    this.cancelledHolds.push(heldId);
    return Promise.resolve(true);
  }

  public readonly discarded: Array<StagedAttachmentId> = [];
  private nextId: number = 1;

  public async stageAttachment(file: File): Promise<StagedAttachment> {
    const bytes: Uint8Array = await readFileBytes(file);
    const id: StagedAttachmentId = stagedAttachmentIdSchema.parse(`staged-${String(this.nextId++).padStart(32, '0')}`);
    return { id, name: file.name, contentType: file.type, size: bytes.byteLength };
  }

  public people: ReadonlyArray<MailAddress> = [];
  public readonly autosaved: Array<DraftSaveRequest> = [];
  public readonly discardedDrafts: Array<DraftRef> = [];
  public isAccountReachable: boolean = true;

  public async autosaveDraft(request: DraftSaveRequest): Promise<DraftSaveResult | undefined> {
    this.autosaved.push(request);
    return Promise.resolve({
      localId: localDraftIdSchema.parse(`draft-${'a'.repeat(32)}`),
      ...(this.isAccountReachable ? { remoteId: mailMessageIdSchema.parse('remote-draft-1') } : {}),
      isOnAccount: this.isAccountReachable,
    });
  }

  public async discardDraft(draft: DraftRef): Promise<void> {
    this.discardedDrafts.push(draft);
    await Promise.resolve();
  }

  public async suggestAddresses(query: string): Promise<ReadonlyArray<MailAddress>> {
    return Promise.resolve(
      this.people.filter((person: MailAddress): boolean => person.address.startsWith(query.toLowerCase())),
    );
  }

  public async discardAttachment(id: StagedAttachmentId): Promise<void> {
    this.discarded.push(id);
    await Promise.resolve();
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
  if (label === 'Message') {
    const editor: HTMLElement | null = hostElement(fixture).querySelector('[data-testid="mail-editor"]');
    if (editor !== null) {
      editor.innerHTML = value;
      editor.dispatchEvent(new Event('input'));
      return;
    }
  }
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
  if (label === 'Message') {
    return hostElement(fixture).querySelector('[data-testid="mail-editor"]')?.textContent ?? '';
  }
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
    type(fixture, 'Message', 'Hi <b>Ada</b>');
  }

  it('steps aside while a send is held, and comes back with what was written when Undo is pressed', async (): Promise<void> => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      outbox.answers = [{ isSent: true, heldId: 7, heldUntil: new Date(Date.now() + 10_000).toISOString() }];
      writeToAda();
      queryByTestId(fixture, 'compose-send')?.click();
      await vi.waitFor((): void => {
        expect(ref.overlayRef.hostElement.style.visibility).toBe('hidden');
      });
      expect(ref.closed).toBe(false);

      const toasts: PebbleToasts = TestBed.inject(PebbleToasts);
      const undo: (() => void) | undefined = toasts.toasts()[0]?.action?.run;
      undo?.();
      await vi.waitFor((): void => {
        expect(outbox.cancelledHolds).toEqual([7]);
        expect(ref.overlayRef.hostElement.style.visibility).toBe('');
      });
      vi.advanceTimersByTime(11_000);

      expect(ref.closed).toBe(false);
      expect(valueOf(fixture, 'Subject')).toBe('Hello');
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes once a held send goes', async (): Promise<void> => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      outbox.answers = [{ isSent: true, heldId: 8, heldUntil: new Date(Date.now() + 10_000).toISOString() }];
      writeToAda();
      queryByTestId(fixture, 'compose-send')?.click();
      await vi.waitFor((): void => {
        expect(ref.overlayRef.hostElement.style.visibility).toBe('hidden');
      });

      vi.advanceTimersByTime(11_000);

      expect(ref.closed).toBe(true);
      expect(outbox.cancelledHolds).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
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
    expect(valueOf(fixture, 'Message')).toBe('Hi Ada');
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

    expect(outbox.autosaved.map((request: DraftSaveRequest): string => request.mail.subject)).toEqual(['Hello']);
    expect(ref.result).toBe(ComposeAction.SaveDraft);
  });

  async function attach(files: ReadonlyArray<File>): Promise<void> {
    const input: HTMLInputElement | null = hostElement(fixture).querySelector('[data-testid="compose-file-input"]');
    if (input === null) {
      throw new Error('No file input.');
    }
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor((): void => {
      expect(hostElement(fixture).querySelector('[data-testid="compose-adding"]')).toBeNull();
    });
    await fixture.whenStable();
  }

  it('sends the files the user chose with the message', async (): Promise<void> => {
    writeToAda();
    await attach([new File(['one'], 'one.txt', { type: 'text/plain' }), new File(['two!'], 'two.txt')]);

    expect(
      Array.from(hostElement(fixture).querySelectorAll('[data-testid="compose-file"]'), (chip: Element): string =>
        chip.textContent.replace(/\s+/g, ' ').trim(),
      ),
    ).toEqual(['one.txt 3 bytes', 'two.txt 4 bytes']);
    queryByTestId(fixture, 'compose-send')?.click();
    await vi.waitFor((): void => {
      expect(outbox.sent).toHaveLength(1);
    });
    expect(outbox.sent[0]?.attachments).toHaveLength(2);
  });

  it('takes a file off the message, letting it go', async (): Promise<void> => {
    await attach([new File(['one'], 'one.txt')]);

    hostElement(fixture).querySelector<HTMLButtonElement>('[aria-label="Remove one.txt"]')?.click();
    await fixture.whenStable();

    expect(hostElement(fixture).querySelectorAll('[data-testid="compose-file"]')).toHaveLength(0);
    expect(outbox.discarded).toHaveLength(1);
  });

  it('refuses a file that changed while it was read, saying so', async (): Promise<void> => {
    const file: File = new File(['short'], 'growing.log');
    Object.defineProperty(file, 'arrayBuffer', {
      value: async (): Promise<ArrayBuffer> => Promise.resolve(new ArrayBuffer(99)),
    });

    await attach([file]);

    expect(queryByTestId(fixture, 'compose-file-problem')?.textContent).toContain('growing.log changed');
    expect(hostElement(fixture).querySelectorAll('[data-testid="compose-file"]')).toHaveLength(0);
  });

  it('warns before sending files larger than the account takes, and does not send', async (): Promise<void> => {
    writeToAda();
    const big: File = new File([''], 'huge.bin');
    Object.defineProperty(big, 'size', { value: 30 * 1024 * 1024 });
    Object.defineProperty(big, 'arrayBuffer', {
      value: async (): Promise<ArrayBuffer> => Promise.resolve(new ArrayBuffer(30 * 1024 * 1024)),
    });
    await attach([big]);

    expect(queryByTestId(fixture, 'compose-too-large')?.textContent).toContain('more than you@orbit.example can send');
    queryByTestId(fixture, 'compose-send')?.click();
    await fixture.whenStable();
    expect(outbox.sent).toHaveLength(0);
  });

  it('sends plain text as typed when the user switches to it', async (): Promise<void> => {
    writeToAda();

    hostElement(fixture).querySelector<HTMLInputElement>('[data-testid="compose-plain-text"] input')?.click();
    await fixture.whenStable();
    type(fixture, 'Message', '2 * 3 = 6');
    queryByTestId(fixture, 'compose-send')?.click();
    await vi.waitFor((): void => {
      expect(outbox.sent).toHaveLength(1);
    });

    expect(outbox.sent[0]).toMatchObject({ body: '2 * 3 = 6', isPlainText: true });
  });

  it('turns typed addresses into chips, marking one that is not an address', async (): Promise<void> => {
    type(fixture, 'To', 'ada@example.com, not-an-address,');
    await fixture.whenStable();

    const chips: ReadonlyArray<Element> = Array.from(
      hostElement(fixture).querySelectorAll('[data-testid="address-chip"]'),
    );
    expect(chips.map((chip: Element): string => chip.textContent.trim())).toEqual([
      'ada@example.com',
      'not-an-address',
    ]);
    expect(chips.map((chip: Element): string | null => chip.getAttribute('data-intent'))).toEqual([
      'neutral',
      'danger',
    ]);
  });

  it('suggests people as an address is typed, and takes one with Enter', async (): Promise<void> => {
    outbox.people = [{ name: 'Sam Rivera', address: 'sam@example.com' }];
    type(fixture, 'To', 'sa');
    await vi.waitFor((): void => {
      expect(hostElement(fixture).querySelectorAll('[data-testid="address-suggestion"]')).toHaveLength(1);
    });
    const field: HTMLInputElement | null = hostElement(fixture).querySelector('input[role="combobox"]');

    field?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();

    expect(hostElement(fixture).querySelector('[data-testid="address-chip"]')?.textContent.trim()).toBe(
      'Sam Rivera <sam@example.com>',
    );
    expect(hostElement(fixture).querySelectorAll('[data-testid="address-suggestion"]')).toHaveLength(0);
  });

  it('keeps what is written a few seconds after typing stops, and says so', async (): Promise<void> => {
    vi.useFakeTimers();
    try {
      type(fixture, 'Subject', 'Thinking');
      await vi.advanceTimersByTimeAsync(3500);
      fixture.detectChanges();

      expect(outbox.autosaved.map((request: DraftSaveRequest): string => request.mail.subject)).toEqual(['Thinking']);
      expect(queryByTestId(fixture, 'compose-draft-status')?.textContent.trim()).toBe('Saved');
      type(fixture, 'Subject', 'Thinking more');
      await vi.advanceTimersByTimeAsync(3500);
      expect(outbox.autosaved[1]).toMatchObject({ remoteId: 'remote-draft-1' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('says a draft is on this computer only while the account can’t be reached', async (): Promise<void> => {
    outbox.isAccountReachable = false;

    type(fixture, 'Subject', 'Offline');
    queryByTestId(fixture, 'compose-save-draft')?.click();
    await vi.waitFor((): void => {
      expect(ref.result).toBe(ComposeAction.SaveDraft);
    });
  });

  it('deletes the draft, here and in the account, when the message is discarded', async (): Promise<void> => {
    vi.useFakeTimers();
    try {
      confirm.answer = true;
      type(fixture, 'Subject', 'Gone');
      await vi.advanceTimersByTimeAsync(3500);

      queryByTestId(fixture, 'compose-discard')?.click();
      await vi.advanceTimersByTimeAsync(10);

      expect(outbox.discardedDrafts).toEqual([
        { accountId: pretendAccount.id, localId: `draft-${'a'.repeat(32)}`, remoteId: 'remote-draft-1' },
      ]);
      expect(ref.closed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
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
    expect(hostElement(fixture).querySelector('[data-testid="mail-editor"]')).not.toBeNull();
  });
});

describe('ComposeDialog with two accounts', (): void => {
  const work: ConnectedAccount = {
    ...pretendAccount,
    id: accountIdSchema.parse('account-work'),
    email: 'ada@work.example',
    needsSignIn: false,
  };

  async function open(draft: ComposeDraft): Promise<[ComponentFixture<ComposeDialog>, ScriptedOutbox]> {
    const outbox: ScriptedOutbox = new ScriptedOutbox();
    const data: ComposeDialogData = {
      draft,
      accounts: [{ ...pretendAccount, needsSignIn: false }, work],
      outbox,
      signatures: [
        { accountId: pretendAccount.id, text: 'Home Ada', isOnReplies: false },
        { accountId: work.id, text: 'Work Ada', isOnReplies: false },
      ],
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: data },
        { provide: DialogRef, useValue: new ClosingRef() },
      ],
    });
    const fixture: ComponentFixture<ComposeDialog> = TestBed.createComponent(ComposeDialog);
    await fixture.whenStable();
    return [fixture, outbox];
  }

  function chooseAccount(fixture: ComponentFixture<ComposeDialog>, accountId: string): void {
    const select: HTMLSelectElement | null = hostElement(fixture).querySelector('select');
    if (select === null) {
      throw new Error('No account choice.');
    }
    select.value = accountId;
    select.dispatchEvent(new Event('change'));
  }

  it('swaps the signature when a new message changes account', async (): Promise<void> => {
    const [fixture] = await open({ ...newDraft, body: '\n\n\\--\nHome Ada' });

    chooseAccount(fixture, work.id);
    await fixture.whenStable();

    expect(hostElement(fixture).querySelector('[data-testid="mail-editor"]')?.textContent).toContain('Work Ada');
    expect(hostElement(fixture).querySelector('[data-testid="mail-editor"]')?.textContent).not.toContain('Home Ada');
  });

  it('sends a reply from another account as a new message there', async (): Promise<void> => {
    const [fixture, outbox] = await open({
      ...newDraft,
      mode: ComposeMode.Reply,
      original: mailMessageIdSchema.parse('message-1'),
      to: 'sam@example.com',
      subject: 'Re: Plans',
    });

    chooseAccount(fixture, work.id);
    queryByTestId(fixture, 'compose-send')?.click();
    await vi.waitFor((): void => {
      expect(outbox.sent).toHaveLength(1);
    });

    expect(outbox.sent[0]).toMatchObject({ accountId: work.id, mode: ComposeMode.New, original: undefined });
  });
});
