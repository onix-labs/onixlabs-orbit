import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { isEmailAddress } from '@shared/mail/is-email-address';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { parseAddressList } from '@shared/mail/parse-address-list';

import { ComposeAction } from '../../services/compose-action';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import { describeSendFailure } from '../../services/describe-send-failure';
import type { ComposeFormControls } from './compose-form-controls';
import { ComposeStatus } from './compose-status';

const formattingHint: string = 'Plain text. **Bold**, *italic*, lists and links work.';

const headings: ReadonlyMap<ComposeMode, string> = new Map<ComposeMode, string>([
  [ComposeMode.New, 'New message'],
  [ComposeMode.Reply, 'Reply'],
  [ComposeMode.ReplyAll, 'Reply all'],
  [ComposeMode.Forward, 'Forward'],
]);

/**
 * Writes a message, a reply or a forward in plain text with basic markdown. It is only ever sent
 * when the user presses Send; Save draft keeps it in the account's Drafts folder. The window stays
 * open until the message has gone, so a failed send loses nothing: it says why and offers Try
 * again and Save as draft. Discarding asks first when anything was written.
 */
@Component({
  selector: 'app-compose-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, Select, TextArea, TextField],
  templateUrl: './compose-dialog.html',
  styleUrl: './compose-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComposeDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly form: FormGroup<ComposeFormControls>;
  protected readonly heading: string;
  protected readonly bodyHint: string;
  protected readonly accountOptions: ReadonlyArray<SelectOption>;
  protected readonly toError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly ccError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly bccError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly accountError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly danger: Intent = Intent.Danger;
  protected readonly status: WritableSignal<ComposeStatus> = signal<ComposeStatus>(ComposeStatus.Editing);
  protected readonly isBusy: Signal<boolean> = computed<boolean>(
    (): boolean => this.status() !== ComposeStatus.Editing,
  );
  protected readonly isSending: Signal<boolean> = computed<boolean>(
    (): boolean => this.status() === ComposeStatus.Sending,
  );
  /** What went wrong with the last send or save, in plain words. */
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) private readonly data: ComposeDialogData,
    private readonly dialogRef: DialogRef<ComposeAction>,
    private readonly confirm: PebbleConfirm,
  ) {
    const draft: ComposeDraft = data.draft;
    this.heading = headings.get(draft.mode) ?? 'New message';
    // The mail service adds the forwarded message itself, so the box starts empty; say so.
    this.bodyHint =
      draft.mode === ComposeMode.Forward
        ? `${formattingHint} The forwarded message goes below what you write.`
        : formattingHint;
    this.accountOptions = data.accounts.map((account: ConnectedAccount): SelectOption => ({
      value: account.id,
      label: `${account.displayName} <${account.email}>`,
    }));
    this.form = formBuilder.group<ComposeFormControls>({
      accountId: formBuilder.control<string>(draft.accountId ?? data.accounts[0]?.id ?? ''),
      to: formBuilder.control<string>(draft.to),
      cc: formBuilder.control<string>(draft.cc),
      bcc: formBuilder.control<string>(draft.bcc),
      subject: formBuilder.control<string>(draft.subject),
      body: formBuilder.control<string>(draft.body),
    });
    // A reply or forward goes from the account the original came to.
    if (draft.mode !== ComposeMode.New) {
      this.form.controls.accountId.disable();
    }
  }

  protected async send(): Promise<void> {
    const mail: OutgoingMail | undefined = this.collect(true);
    if (mail === undefined || this.isBusy()) {
      return;
    }
    this.failure.set(undefined);
    this.status.set(ComposeStatus.Sending);
    let result: MailSendResult;
    try {
      result = await this.data.outbox.send(mail);
    } catch {
      result = { isSent: false };
    }
    this.status.set(ComposeStatus.Editing);
    if (result.isSent) {
      this.dialogRef.close(ComposeAction.Send);
    } else {
      this.failure.set(describeSendFailure(result.failure));
    }
  }

  protected async saveDraft(): Promise<void> {
    const mail: OutgoingMail | undefined = this.collect(false);
    if (mail === undefined || this.isBusy()) {
      return;
    }
    this.failure.set(undefined);
    this.status.set(ComposeStatus.Saving);
    const saved: boolean = await this.data.outbox.saveDraft(mail);
    this.status.set(ComposeStatus.Editing);
    if (saved) {
      this.dialogRef.close(ComposeAction.SaveDraft);
    } else {
      this.failure.set('Orbit could not save the draft. Check your internet connection, then try again.');
    }
  }

  protected async discard(): Promise<void> {
    if (this.isBusy()) {
      return;
    }
    const isSure: boolean =
      !this.hasChanges() ||
      (await this.confirm.ask({
        heading: 'Discard this message?',
        message: 'What you wrote will be lost.',
        confirmLabel: 'Discard',
        cancelLabel: 'Keep writing',
        destructive: true,
      }));
    if (isSure) {
      this.dialogRef.close();
    }
  }

  // Anything the user typed or changed, compared with what the window opened with.
  private hasChanges(): boolean {
    const draft: ComposeDraft = this.data.draft;
    const controls: ComposeFormControls = this.form.controls;
    return (
      controls.to.value !== draft.to ||
      controls.cc.value !== draft.cc ||
      controls.bcc.value !== draft.bcc ||
      controls.subject.value !== draft.subject ||
      controls.body.value !== draft.body
    );
  }

  private collect(needsRecipient: boolean): OutgoingMail | undefined {
    const account: ConnectedAccount | undefined = this.data.accounts.find(
      (candidate: ConnectedAccount): boolean => candidate.id === this.form.controls.accountId.value,
    );
    const to: ReadonlyArray<MailAddress> = parseAddressList(this.form.controls.to.value);
    const cc: ReadonlyArray<MailAddress> = parseAddressList(this.form.controls.cc.value);
    const bcc: ReadonlyArray<MailAddress> = parseAddressList(this.form.controls.bcc.value);
    this.accountError.set(account === undefined ? 'Choose the account to send from.' : undefined);
    this.toError.set(
      needsRecipient && to.length + cc.length + bcc.length === 0 ? 'Add at least one recipient.' : this.invalid(to),
    );
    this.ccError.set(this.invalid(cc));
    this.bccError.set(this.invalid(bcc));
    if (
      account === undefined ||
      this.toError() !== undefined ||
      this.ccError() !== undefined ||
      this.bccError() !== undefined
    ) {
      return undefined;
    }
    return {
      accountId: account.id,
      mode: this.data.draft.mode,
      original: this.data.draft.original,
      to,
      cc,
      bcc,
      subject: this.form.controls.subject.value.replace(/[\r\n]+/g, ' '),
      body: this.form.controls.body.value,
    };
  }

  private invalid(addresses: ReadonlyArray<MailAddress>): string | undefined {
    const wrong: MailAddress | undefined = addresses.find(
      (address: MailAddress): boolean => !isEmailAddress(address.address),
    );
    return wrong === undefined ? undefined : `“${wrong.address}” is not an email address.`;
  }
}
