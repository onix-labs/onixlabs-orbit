import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { firstValueFrom } from 'rxjs';
import { WhenDialog } from '../when-dialog/when-dialog';
import type { WhenDialogData } from '../when-dialog/when-dialog-data';
import { laterChoices } from '../../services/later-choices';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Switch } from '@pebble/components/switch/switch';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { htmlToText } from '@shared/mail/html-to-text';
import { isEmailAddress } from '@shared/mail/is-email-address';
import { attachmentLimitFor } from '@shared/mail/attachment-limit-for';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { LocalDraftId } from '@shared/mail/local-draft-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { MailSignature } from '@shared/mail/mail-signature';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import { isStagedAttachmentId } from '@shared/mail/is-staged-attachment-id';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';
import { parseAddressList } from '@shared/mail/parse-address-list';

import type { AddressBook } from '../../services/address-book';
import { ComposeAction } from '../../services/compose-action';
import { ComposeAttachments } from '../../services/compose-attachments';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import { describeSendFailure } from '../../services/describe-send-failure';
import { formatFileSize } from '../../services/format-file-size';
import type { InlineImageStager } from '../../services/inline-image-stager';
import { normalizeLines } from '../../services/normalize-lines';
import { signatureBlock } from '../../services/signature-block';
import { textToMailMarkdown } from '../../services/text-to-mail-markdown';
import { AddressField } from '../address-field/address-field';
import { MailEditor } from '../mail-editor/mail-editor';
import type { ComposeFormControls } from './compose-form-controls';
import { ComposeStatus } from './compose-status';
import { DraftStatus } from './draft-status';

function validAddresses(typed: string): ReadonlyArray<MailAddress> {
  return parseAddressList(typed).filter((address: MailAddress): boolean => isEmailAddress(address.address));
}

/** What is written is kept this long after typing stops. */
const autosaveDelayMilliseconds: number = 3000;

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
  imports: [
    ReactiveFormsModule,
    AddressField,
    Button,
    Chip,
    DialogShell,
    Icon,
    MailEditor,
    Notice,
    Select,
    Switch,
    TextArea,
    TextField,
  ],
  templateUrl: './compose-dialog.html',
  styleUrl: './compose-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComposeDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly form: FormGroup<ComposeFormControls>;
  protected readonly heading: string;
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
  protected readonly warning: Intent = Intent.Warning;
  protected readonly attachments: ComposeAttachments;
  /** A forward's original files still going with it. */
  protected readonly forwarded: WritableSignal<ReadonlyArray<MailAttachment>>;
  protected readonly book: AddressBook;
  protected readonly pictureStager: InlineImageStager;
  protected readonly draftStatus: WritableSignal<DraftStatus> = signal<DraftStatus>(DraftStatus.Unsaved);
  protected readonly statuses: typeof DraftStatus = DraftStatus;
  private previousAccountId: string;
  private localId: LocalDraftId | undefined;
  private remoteId: MailMessageId | undefined;
  private autosaving: Promise<void> = Promise.resolve();

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) private readonly data: ComposeDialogData,
    private readonly dialogRef: DialogRef<ComposeAction>,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    private readonly dialogs: PebbleDialog,
    destroyRef: DestroyRef,
  ) {
    const draft: ComposeDraft = data.draft;
    this.attachments = new ComposeAttachments(data.outbox);
    this.forwarded = signal<ReadonlyArray<MailAttachment>>(data.draft.forwardable ?? []);
    this.book = data.outbox;
    this.pictureStager = data.outbox;
    this.heading = headings.get(draft.mode) ?? 'New message';
    // The mail service adds the forwarded message itself, so the box starts empty; say so.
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
      isPlainText: formBuilder.control<boolean>(false),
    });
    // Changing the account a message is from changes the signature at its end, if it is untouched.
    this.form.controls.accountId.valueChanges
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe((accountId: string): void => {
        this.swapSignature(accountId);
      });
    this.previousAccountId = this.form.controls.accountId.value;
    this.localId = draft.localId;
    this.remoteId = draft.remoteId;
    // "Saved" is true only until the next change.
    this.form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((): void => {
      if (this.draftStatus() !== DraftStatus.Saving) {
        this.draftStatus.set(DraftStatus.Unsaved);
      }
    });
    // A few seconds after typing stops, what is written is kept: here, then in the account.
    this.form.valueChanges
      .pipe(debounceTime(autosaveDelayMilliseconds), takeUntilDestroyed(destroyRef))
      .subscribe((): void => {
        if (this.status() === ComposeStatus.Editing && this.hasChanges()) {
          void this.autosave();
        }
      });
  }

  protected async send(sendAt?: string): Promise<void> {
    const mail: OutgoingMail | undefined = this.collect(true);
    if (mail === undefined || this.isBusy()) {
      return;
    }
    if (this.attachments.adding() > 0) {
      this.failure.set('Orbit is still adding your files. Send again once they show below.');
      return;
    }
    const tooLarge: string | undefined = this.limitWarning();
    if (tooLarge !== undefined) {
      this.failure.set(tooLarge);
      return;
    }
    this.failure.set(undefined);
    this.status.set(ComposeStatus.Sending);
    // A save still running finishes first, so the message names its draft and the draft goes.
    await this.autosaving;
    const named: OutgoingMail = this.collect(true) ?? mail;
    let result: MailSendResult;
    try {
      result = await this.data.outbox.send(sendAt === undefined ? named : { ...named, sendAt });
    } catch {
      result = { isSent: false };
    }
    this.status.set(ComposeStatus.Editing);
    if (result.isSent && result.heldId !== undefined && result.scheduledFor === undefined) {
      this.holdForUndo(result.heldId, result.heldUntil);
    } else if (result.isSent) {
      this.dialogRef.close(ComposeAction.Send);
    } else {
      this.failure.set(describeSendFailure(result.failure));
    }
  }

  /** Asks when to send the message, then sends it to go then. */
  protected async sendLater(): Promise<void> {
    if (this.collect(true) === undefined || this.isBusy()) {
      return;
    }
    const ref: DialogRef<string | undefined, WhenDialog> = this.dialogs.open<
      string | undefined,
      WhenDialogData,
      WhenDialog
    >(WhenDialog, {
      data: { heading: 'Send later', confirmLabel: 'Schedule', choices: laterChoices(new Date()) },
      label: 'Send later',
      width: '24rem',
    });
    const at: string | undefined = await firstValueFrom(ref.closed);
    if (at !== undefined) {
      await this.send(at);
    }
  }

  // The window steps aside while the message is held, and comes back if Undo is pressed in time;
  // otherwise it closes once the message goes.
  private holdForUndo(heldId: number, until: string | undefined): void {
    const wait: number = Math.max(1000, (until === undefined ? Date.now() : Date.parse(until)) - Date.now());
    const host: HTMLElement = this.dialogRef.overlayRef.hostElement;
    host.style.visibility = 'hidden';
    let isUndone: boolean = false;
    const toast: number = this.toasts.show(
      'Sending…',
      Intent.Neutral,
      {
        label: 'Undo',
        run: (): void => {
          isUndone = true;
          void this.undoSend(heldId, host);
        },
      },
      wait,
    );
    setTimeout((): void => {
      if (!isUndone) {
        this.toasts.dismiss(toast);
        this.toasts.show('Message sent', Intent.Success);
        this.dialogRef.close(ComposeAction.Send);
      }
    }, wait);
  }

  private async undoSend(heldId: number, host: HTMLElement): Promise<void> {
    if (await this.data.outbox.cancelHeld(heldId)) {
      host.style.visibility = '';
      this.toasts.show('Not sent. Carry on writing.', Intent.Neutral);
      return;
    }
    this.toasts.show('It had already gone.', Intent.Neutral);
    this.dialogRef.close(ComposeAction.Send);
  }

  protected async saveDraft(): Promise<void> {
    if (this.isBusy() || this.collect(false) === undefined) {
      return;
    }
    this.failure.set(undefined);
    this.status.set(ComposeStatus.Saving);
    await this.autosave();
    this.status.set(ComposeStatus.Editing);
    if (this.draftStatus() === DraftStatus.Saved || this.draftStatus() === DraftStatus.SavedHere) {
      this.dialogRef.close(ComposeAction.SaveDraft);
    } else {
      this.failure.set('Orbit could not save the draft. Check your internet connection, then try again.');
    }
  }

  // One save at a time, each after the last, so the account never gets two drafts.
  private async autosave(): Promise<void> {
    const mail: OutgoingMail | undefined = this.draftMail();
    if (mail === undefined) {
      return;
    }
    const previous: Promise<void> = this.autosaving;
    const run: Promise<void> = (async (): Promise<void> => {
      await previous;
      this.draftStatus.set(DraftStatus.Saving);
      const saved: DraftSaveResult | undefined = await this.data.outbox.autosaveDraft({
        ...(this.localId === undefined ? {} : { localId: this.localId }),
        ...(this.remoteId === undefined ? {} : { remoteId: this.remoteId }),
        mail,
      });
      if (saved === undefined) {
        this.draftStatus.set(DraftStatus.Unsaved);
        return;
      }
      this.localId = saved.localId;
      this.remoteId = saved.remoteId ?? this.remoteId;
      this.draftStatus.set(saved.isOnAccount ? DraftStatus.Saved : DraftStatus.SavedHere);
    })();
    this.autosaving = run;
    await run;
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
      await this.autosaving;
      await this.attachments.discardAll();
      const account: ConnectedAccount | undefined = this.data.accounts.find(
        (candidate: ConnectedAccount): boolean => candidate.id === this.form.controls.accountId.value,
      );
      if (account !== undefined && (this.localId !== undefined || this.remoteId !== undefined)) {
        await this.data.outbox.discardDraft({
          accountId: account.id,
          ...(this.localId === undefined ? {} : { localId: this.localId }),
          ...(this.remoteId === undefined ? {} : { remoteId: this.remoteId }),
        });
      }
      this.dialogRef.close();
    }
  }

  /**
   * Moves what was written between the formatting editor and plain text, keeping its words: the
   * formatting goes, and plain text's characters stay as typed.
   * @param isPlainText Whether to write in plain text now.
   */
  protected setPlainText(isPlainText: boolean): void {
    const body: string = this.form.controls.body.value;
    this.form.controls.body.setValue(
      isPlainText ? htmlToText(renderMailMarkdown(body)).trim() : textToMailMarkdown(body),
    );
    this.form.controls.isPlainText.setValue(isPlainText);
  }

  private swapSignature(accountId: string): void {
    const old: string = normalizeLines(this.signatureBlockOf(this.previousAccountId));
    this.previousAccountId = accountId;
    if (this.data.draft.mode !== ComposeMode.New) {
      return;
    }
    const body: string = normalizeLines(this.form.controls.body.value);
    if (old === '' ? body === '' : body.endsWith(old)) {
      const kept: string = body.slice(0, body.length - old.length).trimEnd();
      this.form.controls.body.setValue(`${kept}${this.signatureBlockOf(accountId)}`);
    }
  }

  private signatureBlockOf(accountId: string): string {
    return signatureBlock(
      (this.data.signatures ?? []).find((signature: MailSignature): boolean => signature.accountId === accountId),
    );
  }

  protected async filesPasted(files: ReadonlyArray<File>): Promise<void> {
    await this.attachments.add(files);
  }

  protected sizeOf(file: StagedAttachment): string {
    return formatFileSize(file.size);
  }

  /** Says, before sending, when the files are more than the chosen account's service takes. */
  protected limitWarning(): string | undefined {
    const account: ConnectedAccount | undefined = this.data.accounts.find(
      (candidate: ConnectedAccount): boolean => candidate.id === this.form.controls.accountId.value,
    );
    const total: number =
      this.attachments.totalBytes() +
      this.forwarded().reduce((sum: number, attachment: MailAttachment): number => sum + attachment.size, 0);
    if (account === undefined || total <= attachmentLimitFor(account.provider)) {
      return undefined;
    }
    return `These files add up to ${formatFileSize(total)}, more than ${account.email} can send in one message (${formatFileSize(attachmentLimitFor(account.provider))}). Remove some to send it.`;
  }

  protected async chooseFiles(event: Event): Promise<void> {
    const input: EventTarget | null = event.target;
    if (input instanceof HTMLInputElement && input.files !== null) {
      const files: ReadonlyArray<File> = Array.from(input.files);
      // Cleared at once, so choosing the same file again still adds it.
      input.value = '';
      await this.attachments.add(files);
    }
  }

  protected allowDrop(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files') === true) {
      event.preventDefault();
    }
  }

  protected async dropFiles(event: DragEvent): Promise<void> {
    const files: ReadonlyArray<File> = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) {
      event.preventDefault();
      await this.attachments.add(files);
    }
  }

  protected async pasteFiles(event: ClipboardEvent): Promise<void> {
    const files: ReadonlyArray<File> = Array.from(event.clipboardData?.files ?? []);
    if (files.length > 0) {
      event.preventDefault();
      await this.attachments.add(files);
    }
  }

  protected removeForwarded(attachment: MailAttachment): void {
    this.forwarded.set(this.forwarded().filter((candidate: MailAttachment): boolean => candidate.id !== attachment.id));
  }

  protected forwardedSize(attachment: MailAttachment): string {
    return formatFileSize(attachment.size);
  }

  protected async removeFile(file: StagedAttachment): Promise<void> {
    await this.attachments.remove(file);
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
      controls.body.value !== draft.body ||
      this.attachments.files().length > 0
    );
  }

  // What is written, for a draft: addresses not yet finished are left out rather than refused.
  private draftMail(): OutgoingMail | undefined {
    const account: ConnectedAccount | undefined = this.data.accounts.find(
      (candidate: ConnectedAccount): boolean => candidate.id === this.form.controls.accountId.value,
    );
    if (account === undefined) {
      return undefined;
    }
    return this.mailFrom(
      account,
      validAddresses(this.form.controls.to.value),
      validAddresses(this.form.controls.cc.value),
      validAddresses(this.form.controls.bcc.value),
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
    return this.mailFrom(account, to, cc, bcc);
  }

  private mailFrom(
    account: ConnectedAccount,
    to: ReadonlyArray<MailAddress>,
    cc: ReadonlyArray<MailAddress>,
    bcc: ReadonlyArray<MailAddress>,
  ): OutgoingMail {
    // A reply sent from another account than the one it came to is a new message there: the other
    // account can't name the original, so it goes without the thread's headers.
    const isOwnAccount: boolean = account.id === this.data.draft.accountId;
    return {
      ...(this.localId === undefined ? {} : { draftLocalId: this.localId }),
      ...(this.remoteId === undefined || !isOwnAccount ? {} : { draftRemoteId: this.remoteId }),
      accountId: account.id,
      mode: isOwnAccount ? this.data.draft.mode : ComposeMode.New,
      original: isOwnAccount ? this.data.draft.original : undefined,
      to,
      cc,
      bcc,
      subject: this.form.controls.subject.value.replace(/[\r\n]+/g, ' '),
      body: this.form.controls.body.value,
      ...(this.form.controls.isPlainText.value ? { isPlainText: true } : {}),
      ...(this.attachments.files().length === 0 ? {} : { attachments: this.attachments.ids() }),
      ...this.inlineImagesOf(this.form.controls.body.value),
      ...(isOwnAccount && this.data.draft.mode === ComposeMode.Forward && this.forwarded().length > 0
        ? {
            forwardedAttachments: this.forwarded().map((attachment: MailAttachment): MailAttachmentId => attachment.id),
          }
        : {}),
    };
  }

  // The pictures a formatted message shows, as its Markdown names them; plain text has none.
  private inlineImagesOf(body: string): Partial<OutgoingMail> {
    if (this.form.controls.isPlainText.value) {
      return {};
    }
    const ids: ReadonlyArray<StagedAttachmentId> = [...body.matchAll(/\(cid:(staged-[0-9a-f]{32})\)/g)].flatMap(
      (match: RegExpExecArray): ReadonlyArray<StagedAttachmentId> => {
        const id: string | undefined = match[1];
        return isStagedAttachmentId(id) ? [id] : [];
      },
    );
    return ids.length === 0 ? {} : { inlineImages: [...new Set<StagedAttachmentId>(ids)] };
  }

  private invalid(addresses: ReadonlyArray<MailAddress>): string | undefined {
    const wrong: MailAddress | undefined = addresses.find(
      (address: MailAddress): boolean => !isEmailAddress(address.address),
    );
    return wrong === undefined ? undefined : `“${wrong.address}” is not an email address.`;
  }
}
